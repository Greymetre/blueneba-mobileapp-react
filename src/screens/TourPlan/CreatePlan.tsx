import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import AppText from '../../components/AppText/AppText';
import store from '../../components/redux/Store';
import { BASE_URL } from '../../api/AxiosClient';
import { colors } from '../../utils/Colors';

type TourRow = {
  id: string;
  date: Date | null;
  town: string;
  objective: string;
};

const createEmptyRow = (): TourRow => ({
  id: `${Date.now()}-${Math.random()}`,
  date: null,
  town: '',
  objective: '',
});

const formatApiDate = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}-${month}-${date.getFullYear()}`;
};

const formatDisplayDate = (date: Date | null) => {
  if (!date) return 'Select Date';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const CreatePlan = ({ navigation, route }: any) => {
  const userId = route?.params?.item;
  const [rows, setRows] = useState<TourRow[]>([createEmptyRow()]);
  const [activeDateRowId, setActiveDateRowId] = useState<string | null>(null);
  const [pickerDate, setPickerDate] = useState(new Date());
  const [submitting, setSubmitting] = useState(false);

  const updateRow = (id: string, changes: Partial<TourRow>) => {
    setRows(current => current.map(row => row.id === id ? { ...row, ...changes } : row));
  };

  const addRow = () => {
    const incompleteRow = rows.find(row => !row.date || !row.town.trim() || !row.objective.trim());
    if (incompleteRow) {
      Toast.show({ type: 'error', text1: 'Complete the current row before adding another' });
      return;
    }
    setRows(current => [...current, createEmptyRow()]);
  };

  const removeRow = (id: string) => {
    setRows(current => current.length === 1 ? current : current.filter(row => row.id !== id));
  };

  const saveSelectedDate = (selectedDate: Date) => {
    if (!activeDateRowId) return;
    const duplicate = rows.some(row =>
      row.id !== activeDateRowId && row.date && formatApiDate(row.date) === formatApiDate(selectedDate),
    );
    if (duplicate) {
      Toast.show({ type: 'error', text1: 'Date already selected' });
      return;
    }
    updateRow(activeDateRowId, { date: selectedDate });
    setActiveDateRowId(null);
  };

  const openDatePicker = (row: TourRow) => {
    setPickerDate(row.date || new Date());
    setActiveDateRowId(row.id);
  };

  const handleAndroidDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (event.type === 'dismissed' || !selectedDate) {
      setActiveDateRowId(null);
      return;
    }
    saveSelectedDate(selectedDate);
  };

  const submitTourPlan = async () => {
    if (!userId) {
      Toast.show({ type: 'error', text1: 'User ID is missing' });
      return;
    }

    const invalidIndex = rows.findIndex(row => !row.date || !row.town.trim() || !row.objective.trim());
    if (invalidIndex >= 0) {
      Toast.show({
        type: 'error',
        text1: `Complete Date, Visit Town and Objective in row ${invalidIndex + 1}`,
      });
      return;
    }

    const token = store.getState().auth?.token;
    if (!token) {
      Toast.show({ type: 'error', text1: 'Authentication token not found' });
      return;
    }

    const params = new URLSearchParams();
    params.append('user_id', String(userId));
    rows.forEach(row => {
      params.append('date[]', formatApiDate(row.date!));
      params.append('town[]', row.town.trim());
      params.append('objectives[]', row.objective.trim());
    });

    setSubmitting(true);
    try {
      const response = await fetch(`${BASE_URL}api/tour/add?${params.toString()}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.message || 'Could not create tour plan');

      Toast.show({ type: 'success', text1: result?.message || 'Tour plan created successfully' });
      navigation.goBack();
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error?.message || 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={localStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={localStyles.content} keyboardShouldPersistTaps="handled">
        <AppText size={18} color="black" family="InterSemiBold">Create Tour Plan</AppText>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={localStyles.tableScroll}>
          <View>
            <View style={localStyles.headerRow}>
              <View style={[localStyles.headerCell, localStyles.actionColumn]}>
                <AppText size={12} color="white" family="InterSemiBold">#</AppText>
              </View>
              <View style={[localStyles.headerCell, localStyles.dateColumn]}>
                <AppText size={13} color="white" family="InterSemiBold">Date</AppText>
              </View>
              <View style={[localStyles.headerCell, localStyles.townColumn]}>
                <AppText size={13} color="white" family="InterSemiBold">Visit Town</AppText>
              </View>
              <View style={[localStyles.headerCell, localStyles.objectiveColumn]}>
                <AppText size={13} color="white" family="InterSemiBold">Objective</AppText>
              </View>
            </View>

            {rows.map((row, index) => (
              <View key={row.id} style={localStyles.dataRow}>
                <View style={[localStyles.dataCell, localStyles.actionColumn]}>
                  {rows.length > 1 ? (
                    <Pressable style={localStyles.removeButton} onPress={() => removeRow(row.id)}>
                      <AppText size={16} color="white">−</AppText>
                    </Pressable>
                  ) : <AppText size={13} color="#64748B">{index + 1}</AppText>}
                </View>
                <Pressable
                  style={[localStyles.dataCell, localStyles.dateColumn]}
                  onPress={() => openDatePicker(row)}
                >
                  <AppText size={13} color={row.date ? 'black' : '#718096'}>
                    {formatDisplayDate(row.date)}
                  </AppText>
                </Pressable>
                <View style={[localStyles.dataCell, localStyles.townColumn]}>
                  <TextInput
                    style={localStyles.input}
                    placeholder="Enter town"
                    placeholderTextColor="#94A3B8"
                    value={row.town}
                    onChangeText={town => updateRow(row.id, { town })}
                  />
                </View>
                <View style={[localStyles.dataCell, localStyles.objectiveColumn]}>
                  <TextInput
                    style={localStyles.input}
                    placeholder="Enter objective"
                    placeholderTextColor="#94A3B8"
                    value={row.objective}
                    onChangeText={objective => updateRow(row.id, { objective })}
                  />
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        <Pressable style={localStyles.addButton} onPress={addRow}>
          <AppText size={14} color={colors.blue} family="InterSemiBold">+ Add More</AppText>
        </Pressable>

        <Pressable
          style={[localStyles.submitButton, submitting && localStyles.disabledButton]}
          disabled={submitting}
          onPress={submitTourPlan}
        >
          {submitting
            ? <ActivityIndicator color="white" />
            : <AppText size={15} color="white" family="InterSemiBold">Submit Tour Plan</AppText>}
        </Pressable>
      </ScrollView>

      {activeDateRowId && Platform.OS === 'android' && (
        <DateTimePicker
          value={pickerDate}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onChange={handleAndroidDateChange}
        />
      )}

      <Modal
        visible={!!activeDateRowId && Platform.OS === 'ios'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveDateRowId(null)}
      >
        <View style={localStyles.modalOverlay}>
          <View style={localStyles.dateModal}>
            <View style={localStyles.modalHeader}>
              <Pressable onPress={() => setActiveDateRowId(null)}>
                <AppText size={15} color="#64748B" family="InterSemiBold">Cancel</AppText>
              </Pressable>
              <AppText size={16} color="black" family="InterSemiBold">Select Date</AppText>
              <Pressable onPress={() => saveSelectedDate(pickerDate)}>
                <AppText size={15} color={colors.blue} family="InterSemiBold">Done</AppText>
              </Pressable>
            </View>
            <DateTimePicker
              value={pickerDate}
              mode="date"
              display="spinner"
              minimumDate={new Date()}
              onChange={(_, selectedDate) => selectedDate && setPickerDate(selectedDate)}
              style={localStyles.iosDatePicker}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const localStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  content: { padding: 18, paddingBottom: 40 },
  tableScroll: { marginTop: 22 },
  headerRow: { flexDirection: 'row', backgroundColor: colors.blue, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  dataRow: { flexDirection: 'row', backgroundColor: 'white' },
  headerCell: { height: 46, justifyContent: 'center', paddingHorizontal: 10, borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.25)' },
  dataCell: { minHeight: 58, justifyContent: 'center', paddingHorizontal: 8, borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#D7DFEA' },
  actionColumn: { width: 48, alignItems: 'center' },
  dateColumn: { width: 130 },
  townColumn: { width: 170 },
  objectiveColumn: { width: 220 },
  input: { minHeight: 50, paddingHorizontal: 4, color: '#111827', fontSize: 14 },
  removeButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center' },
  addButton: { marginTop: 16, height: 44, borderWidth: 1, borderColor: colors.blue, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white' },
  submitButton: { marginTop: 24, height: 50, borderRadius: 10, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  disabledButton: { opacity: 0.6 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  dateModal: { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 28 },
  modalHeader: { height: 56, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  iosDatePicker: { height: 220 },
});

export default CreatePlan;
