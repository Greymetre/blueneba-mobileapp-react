import { View, FlatList, ScrollView, Pressable, Alert, ActivityIndicator, TextInput, Keyboard, RefreshControl } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { styles } from './styles'
import AppText from '../../components/AppText/AppText'
import { normalizeTourPlanResponse, TourPlanListItem, useMutateChangeTourStatusApi, useMutateTourPlanSelectUserApi } from '../../api/query/TourPlanApi'
import { colors } from '../../utils/Colors'
import { CalenderIcon } from '../../assets/svgs/SvgsFile'
import CustomerCalendar from '../../components/CustomCalendar/CalendarPopupView'
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet'
import Toast from 'react-native-toast-message'
import { useAppSelector } from '../../components/redux/Store'
import { SafeAreaView } from 'react-native-safe-area-context'

const UserTourList = ({ route }: any) => {
  const routeItem = route?.params?.item
  const userId = route?.params?.item?.value; // assuming this is the selected user_id

  const [tourPlanData, setTourPlanData] = useState<TourPlanListItem[]>([])
  const { mutateAsync: mutateTOurSelectPlan } = useMutateTourPlanSelectUserApi();
  const [loading, setLoading] = useState<boolean>(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [fullPlanData, setFullPlanData] = useState<any>(null);
  const [selectedStatus, setSelectedStatus] = useState<number | null | any>(null);
  const [remark, setRemark] = useState('');
  const statusSheetRef = useRef<ActionSheetRef>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const { mutateAsync: changeStatusApi } = useMutateChangeTourStatusApi();
  // ── Date range state ────────────────────────────────────────
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [rangeType, setRangeType] = useState<string>('custom'); // optional
  const { user } = useAppSelector((state) => state.auth);


  // Format date helper (same as AttendanceReport)
  const formatYYYYMMDD = (date: Date | null): string | undefined => {
    if (!date) return undefined;
    return date.toISOString().split('T')[0];
  };

  const loadTourPlans = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      const payload: any = { user_id: userId };

      if (startDate && endDate) {
        payload.start_date = formatYYYYMMDD(startDate);
        payload.end_date = formatYYYYMMDD(endDate);
      }

      const res = await mutateTOurSelectPlan(payload);

      const normalized = normalizeTourPlanResponse(res);

      if (normalized.successful) {
        setTourPlanData(normalized.items);
        setFullPlanData({ ...res?.data, hierarchy_level: normalized.hierarchyLevel });
      } else {
        setTourPlanData([]);
        if (normalized.message) {
          Toast.show({ type: 'error', text1: normalized.message });
        }
      }
    } catch (error: any) {
      console.log('Error fetching tour plans:', error);
      Alert.alert('Error', error?.response?.data?.message || 'Failed to load tour plans');
    } finally {
      setLoading(false);
    }
  };

  const openStatusSheet = (item: any) => {
    setSelectedItem(item);
    setSelectedStatus(null);
    setRemark('');
    statusSheetRef.current?.show();
  };

  // Load initially (without date filter) + whenever dates change
  useEffect(() => {
    loadTourPlans();
    // loadTourPlans intentionally uses the latest selected date values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, userId]);



  // const saveStatus = async () => {
  //   try {
  //     if (selectedStatus === null) {
  //       Toast.show({
  //         type: 'error',
  //         text1: 'Please select status',
  //       });
  //       return;
  //     }

  //     if (selectedStatus === 2 && !remark.trim()) {
  //       Toast.show({
  //         type: 'error',
  //         text1: 'Remark is required',
  //       });
  //       return;
  //     }

  //     setStatusLoading(true);

  //     await changeStatusApi({
  //       tour_id: selectedItem.id,
  //       status: selectedStatus,
  //       remark: selectedStatus === 2 ? remark : '',
  //     });

  //     Toast.show({
  //       type: 'success',
  //       text1:
  //         selectedStatus === 1
  //           ? 'Approved successfully'
  //           : selectedStatus === 2
  //             ? 'Rejected successfully'
  //             : 'Status updated',
  //     });

  //     statusSheetRef.current?.hide();
  //     loadTourPlans();

  //   } catch (e) {
  //     Toast.show({
  //       type: 'error',
  //       text1: 'Failed to update status',
  //     });
  //   } finally {
  //     setStatusLoading(false);
  //   }
  // };

  const saveStatus = async () => {
    try {
      if (selectedStatus === null) {
        Toast.show({
          type: 'error',
          text1: 'Please select a status',
        });
        return;
      }

      if (selectedStatus === 2 && !remark.trim()) {
        Toast.show({
          type: 'error',
          text1: 'Please enter a rejection remark',
        });
        return;
      }

      // ✅ APPROVE CONFIRMATION
      if (selectedStatus === 1) {
        Alert.alert(
          'Confirm Approval',
          'Are you sure you want to approve this tour plan?',
          [
            {
              text: 'Cancel',
              style: 'cancel',
            },
            {
              text: 'Yes, Approve',
              onPress: () => handleSubmit(),
            },
          ]
        );
        return;
      }

      // for reject / pending directly submit
      handleSubmit();

    } catch {
      Toast.show({
        type: 'error',
        text1: 'Something went wrong',
      });
    }
  };

  const handleSubmit = async () => {
    try {
      Keyboard.dismiss();
      setStatusLoading(true);

      await changeStatusApi({
        tour_id: Number(selectedItem.id),
        status: selectedStatus,
        remark: selectedStatus === 2 ? remark : '',
      });

      Toast.show({
        type: 'success',
        text1:
          selectedStatus === 1
            ? 'Tour plan approved successfully'
            : selectedStatus === 2
              ? 'Tour plan rejected successfully'
              : 'Status updated successfully',
      });

      statusSheetRef.current?.hide();
      loadTourPlans();

    } catch {
      Toast.show({
        type: 'error',
        text1: 'Failed to update status',
      });
    } finally {
      setStatusLoading(false);
    }
  };

  const handleApplyDateRange = (start: Date | null, end: Date | null, type: string) => {
    if (!start || !end) {
      Alert.alert('Invalid range', 'Please select both start and end dates.');
      return;
    }

    // Normalize (remove time part if backend expects pure date)
    const s = new Date(start);
    s.setHours(0, 0, 0, 0);
    const e = new Date(end);
    e.setHours(23, 59, 59, 999);

    setStartDate(s);
    setEndDate(e);
    setRangeType(type);
    setShowCalendar(false);
    // loadTourPlans() will be triggered by useEffect
  };

  const renderItem = ({ item }: { item: TourPlanListItem }) => {
    const canChangeStatus = String(user?.id) !== String(item.userId) && fullPlanData?.hierarchy_level <= 2;
    const statusColor = item.statusCode === 1
      ? '#339D4F'
      : item.statusCode === 2
        ? '#D31111'
        : '#E78422';

    return (
      <View style={{ marginHorizontal: 16, marginBottom: 12, padding: 16, borderRadius: 12, backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0' }}>
        <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <AppText size={12} color="#718096">Plan date</AppText>
            <AppText size={16} color="black" family="InterSemiBold">{item.date || '—'}</AppText>
          </View>
          <Pressable
            disabled={!canChangeStatus}
            onPress={() => openStatusSheet(item)}
            style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20, backgroundColor: `${statusColor}18`, borderWidth: 1, borderColor: `${statusColor}55` }}
          >
            <AppText align="center" family="InterSemiBold" color={statusColor} size={12}>
              {item.status}
            </AppText>
          </Pressable>
        </View>

        <View style={{ marginTop: 16 }}>
          <AppText size={12} color="#718096">Visit town</AppText>
          <AppText size={14} color="black" family="InterMedium">{item.town || '—'}</AppText>
        </View>

        <View style={{ marginTop: 16 }}>
          <AppText size={12} color="#718096">Objective</AppText>
          <AppText size={14} color="black">{item.objectives || '—'}</AppText>
        </View>

        {item.statusCode === 2 && !!item.remark && (
          <View style={{ marginTop: 16, padding: 10, borderRadius: 8, backgroundColor: '#FEF2F2' }}>
            <AppText size={12} color="#991B1B">Rejection remark</AppText>
            <AppText size={14} color="#7F1D1D">{item.remark}</AppText>
          </View>
        )}
      </View>
    );
  };
  return (
    <SafeAreaView style={[styles.container,]} edges={['bottom']}>
      <View style={styles.container}>
        <View style={[styles.row, { padding: 16 }]}>
          <AppText size={16} color='black' family='InterMedium'>Tour plan :{'  '}</AppText>
          <AppText size={16} transform='capitalize' color='black' family='InterSemiBold' underline='underline'>{routeItem?.label}</AppText>
        </View>
        <Pressable
          style={{
            marginHorizontal: 16,
            marginBottom: 12,
            padding: 12,
            backgroundColor: 'rgba(57, 82, 153, 0.07)',
            borderRadius: 8,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
          onPress={() => setShowCalendar(true)}
        >
          <AppText size={14} color={startDate && endDate ? 'black' : '#718096'}>
            {startDate && endDate
              ? `${formatYYYYMMDD(startDate)}  –  ${formatYYYYMMDD(endDate)}`
              : 'Select date range to filter'}
          </AppText>
          <CalenderIcon size={20} color={colors.blue} />
        </Pressable>


        {loading ? (
          <ActivityIndicator size="large" color={colors.blue} style={{ marginTop: 60 }} />
        ) : tourPlanData.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <AppText size={16} color="#718096">
              No tour plans found
              {startDate && endDate ? ' in selected date range' : ''}
            </AppText>
          </View>
        ) : (
          <FlatList
            data={tourPlanData}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: 4, paddingBottom: 40 }}
            refreshControl={(
              <RefreshControl refreshing={loading} onRefresh={loadTourPlans} tintColor={colors.blue} />
            )}
          />
        )}
        {
          showCalendar && (
            <CustomerCalendar
              showCal={showCalendar}
              setShowCal={setShowCalendar}
              initialStartDate={startDate}
              initialEndDate={endDate}
              setStartDates={setStartDate}
              setEndDates={setEndDate}
              setRange={setRangeType}
              range={rangeType}
              onApplyClick={handleApplyDateRange}
              minimumDate={null}
              calendarType="reminder"
            // minimumDate={new Date(2023, 0, 1)}   // optional
            />
          )
        }

        <ActionSheet
          ref={statusSheetRef}
          gestureEnabled
          closable
          closeOnTouchBackdrop
          statusBarTranslucent
          containerStyle={{
            backgroundColor: 'white',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
          }}
          indicatorStyle={{ backgroundColor: colors.blue, width: 60 }}
        >
          {/* <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        > */}
          <View style={{ padding: 20, paddingBottom: 30 }}>

            <AppText
              size={18}
              family="InterSemiBold"
              color="black"
              style={{ marginBottom: 20, textAlign: 'center' }}
            >
              Change Status
            </AppText>

            <ScrollView style={{}}>

              {[
                { label: 'Pending', value: 0 },
                { label: 'Approved', value: 1 },
                { label: 'Rejected', value: 2 },
              ].map(opt => (
                <Pressable
                  key={opt.value}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: '#eee',
                    backgroundColor:
                      selectedStatus === opt.value
                        ? 'rgba(57,82,153,0.08)'
                        : 'transparent',
                  }}
                  onPress={() => setSelectedStatus(opt.value)}
                >
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      borderWidth: 2,
                      borderColor:
                        selectedStatus === opt.value ? colors.blue : '#ccc',
                      backgroundColor:
                        selectedStatus === opt.value ? colors.blue : 'transparent',
                      marginRight: 14,
                    }}
                  />
                  <AppText size={16} family="InterRegular" color="black">
                    {opt.label}
                  </AppText>
                </Pressable>
              ))}

              {/* REMARK INPUT (ONLY FOR REJECT) */}
              {selectedStatus === 2 && (
                <View
                  style={{
                    marginTop: 12,
                    padding: 12,
                    backgroundColor: '#f9f9f9',
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#eee',
                  }}
                >
                  <TextInput
                    style={{
                      fontSize: 16,
                      color: '#000',
                      minHeight: 60,
                      textAlignVertical: 'top',
                    }}
                    placeholder="Enter remark..."
                    placeholderTextColor="#999"
                    value={remark}
                    onChangeText={setRemark}
                    multiline
                    maxLength={120}
                  />
                </View>
              )}
              <View style={{ height: 40 }} />
            </ScrollView>

            {/* SUBMIT BUTTON */}
            <Pressable
              onPress={saveStatus}
              disabled={statusLoading}
              style={({ pressed }) => ({
                marginTop: 28,
                backgroundColor: statusLoading
                  ? '#a0aec0'
                  : pressed
                    ? '#2f4bb5'
                    : colors.blue,
                paddingVertical: 14,
                borderRadius: 12,
                alignItems: 'center',
                opacity: statusLoading ? 0.7 : 1,
              })}
            >
              {statusLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <AppText size={16} color="white" family="InterBold">
                  Done
                </AppText>
              )}
            </Pressable>

          </View>
          {/* </KeyboardAvoidingView> */}
        </ActionSheet>
      </View>
    </SafeAreaView>
  )
}

export default UserTourList
