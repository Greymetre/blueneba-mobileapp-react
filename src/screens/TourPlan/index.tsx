import { View, FlatList, Pressable, ActivityIndicator, TextInput, TouchableWithoutFeedback, Keyboard } from 'react-native'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { styles } from './styles'
import { rw } from '../../utils/responsive'
import AppText from '../../components/AppText/AppText'
import { ArrowDownIcon, CreateIcon, EyeIcon } from '../../assets/svgs/SvgsFile'
import { colors } from '../../utils/Colors'
import Toast from 'react-native-toast-message'
import store from '../../components/redux/Store'
import { fonts, shadowStyle } from '../../utils/typography'

interface DropdownUser {
  label: string;
  value: number | string;
}

interface NormalizedUserList {
  users: DropdownUser[];
  currentPage: number;
  lastPage: number;
  statusCounts: { approved: number; pending: number; rejected: number } | null;
  successful: boolean;
  message: string;
}

const normalizeUserListResponse = (payload: any): NormalizedUserList => {
  const body = payload?.data ?? payload ?? {};
  const container = body?.data ?? body;
  const usersContainer = container?.users ?? container?.user_list ?? container?.userList ??
    container?.user_data ?? container?.userData ?? body?.users ?? body?.user_list ??
    body?.userList ?? body?.user_data ?? body?.userData;
  const rawUsers = [
    Array.isArray(container) ? container : undefined,
    container?.data,
    container?.users,
    container?.user_list,
    container?.userList,
    container?.user_data,
    container?.userData,
    container?.items,
    container?.records,
    usersContainer?.data,
    usersContainer?.items,
    usersContainer?.records,
    body?.users,
    body?.user_list,
    body?.userList,
    body?.user_data,
    body?.userData,
    body?.items,
    body?.records,
  ].find(Array.isArray) || [];
  const pagination = usersContainer?.pagination ?? usersContainer?.meta ??
    body?.pagination ?? body?.meta ?? container?.pagination ?? container?.meta ?? usersContainer ?? container;
  const counts = payload?.status_counts ?? body?.status_counts ?? container?.status_counts ??
    payload?.counts ?? body?.counts ?? container?.counts;
  const status = payload?.status ?? body?.status;

  const users = rawUsers.reduce((result: DropdownUser[], user: any) => {
    const fullName = [user?.first_name ?? user?.firstName, user?.last_name ?? user?.lastName]
      .filter(Boolean).join(' ');
    const label = user?.name ?? user?.user_name ?? user?.username ?? user?.full_name ??
      user?.employee_name ?? user?.employeeName ?? user?.label ?? fullName;
    const value = user?.user_id ?? user?.userid ?? user?.userId ?? user?.employee_id ??
      user?.employeeId ?? user?.id ?? user?.value;
    if (label && value !== undefined && value !== null) {
      result.push({ label: String(label), value });
    }
    return result;
  }, []);
  const currentPage = Number(pagination?.current_page ?? pagination?.currentPage ?? 1);
  const lastPage = Number(
    payload?.page_count ?? body?.page_count ?? container?.page_count ??
    pagination?.last_page ?? pagination?.lastPage ?? currentPage
  );

  return {
    users,
    currentPage: Number.isFinite(currentPage) ? currentPage : 1,
    lastPage: Number.isFinite(lastPage) ? lastPage : 1,
    statusCounts: counts ? {
      approved: Number(counts.approved ?? counts.approve ?? counts.accepted ?? 0),
      pending: Number(counts.pending ?? 0),
      rejected: Number(counts.rejected ?? counts.reject ?? 0),
    } : null,
    successful: ![false, 0, '0', 'false', 'error', 'failed'].includes(status),
    message: String(payload?.message ?? body?.message ?? 'Could not load users'),
  };
};

const mergeUniqueUsers = (current: DropdownUser[], incoming: DropdownUser[]) => {
  const merged = new Map(current.map(user => [String(user.value), user]));
  incoming.forEach(user => merged.set(String(user.value), user));
  return Array.from(merged.values());
};

const normalizeUserOptions = (payload: any): DropdownUser[] => {
  const rawUsers = payload?.users ?? payload?.data?.users ?? payload?.data?.data?.users;
  if (!Array.isArray(rawUsers)) return normalizeUserListResponse(payload).users;

  return rawUsers.reduce((options: DropdownUser[], user: any) => {
    const label = user?.name ?? user?.user_name ?? user?.full_name ?? user?.label;
    const value = user?.id ?? user?.user_id ?? user?.value;
    if (label && value !== undefined && value !== null) {
      options.push({ label: String(label), value });
    }
    return options;
  }, []);
};

type TourPlanPageProps = {
  navigation: any
}
const TourPlanPage = ({ navigation }: TourPlanPageProps) => {

  const [selectedUserName, setSelectedUserName] = useState<string>('Select User');
  const [hasShowDropDown, setHasShowDropDown] = useState<any>(false)
  const [users, setUsers] = useState<DropdownUser[]>([]);
  const [usersSelect, setUsersSelect] = useState<DropdownUser[]>([]);
  const [allUserOptions, setAllUserOptions] = useState<DropdownUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | string | null>(null);
  const [userSearchText, setUserSearchText] = useState('');
  const mainRequestId = useRef(0);
  const dropdownRequestId = useRef(0);

  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [dropDownpage, setDropDownpage] = useState<number>(1);
  const [hasMoreDropDown, setHasMoreDropDown] = useState<boolean>(true);
  const [loadingDropDown, setLoadingDropDown] = useState<boolean>(false);


  const getTourUserListUrl = useCallback((pageNum = 1, searchName = '') => {
    const params = new URLSearchParams({
      page: String(pageNum),
      pageSize: '50',
    });

    if (searchName) params.append('search_name', searchName);
    return `https://indicsolar.fieldkonnect.io/api/tour/userlist?${params.toString()}`;
  }, []);

  const resetTourUserList = () => {
    mainRequestId.current += 1;
    dropdownRequestId.current += 1;
    setUsers([]);
    setUsersSelect([]);
    setAllUserOptions([]);
    setPage(1);
    setDropDownpage(1);
    setHasMore(true);
    setHasMoreDropDown(true);
    setSelectedUserId(null);
    setSelectedUserName('Select User');
    setUserSearchText('');
  };

  const token = store.getState()?.auth?.token;

  // Fetch paginated user list
  const fetchUsers = useCallback(async (pageNum = 1, searchName = '') => {
    if (!token) {
      Toast.show({ type: 'error', text1: 'Authentication token not found' });
      return;
    }

    const requestId = ++mainRequestId.current;
    setLoading(true);

    try {
      const url = getTourUserListUrl(pageNum, searchName);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error(`Failed to fetch users (${response.status})`);

      const json = await response.json();
      const normalized = normalizeUserListResponse(json);

      if (!normalized.successful) {
        throw new Error(normalized.message);
      }

      if (requestId !== mainRequestId.current) return;

      setUsers(prev => pageNum === 1 ? normalized.users : mergeUniqueUsers(prev, normalized.users));
      setHasMore(pageNum < normalized.lastPage);
      setPage(pageNum);
    } catch (err: any) {
      if (requestId !== mainRequestId.current) return;
      console.error('User fetch error:', err);
      Toast.show({ type: 'error', text1: err?.message || 'Could not load users' });
    } finally {
      if (requestId === mainRequestId.current) setLoading(false);
    }
  }, [token, getTourUserListUrl]);

  const fetchUsersDataSelect = useCallback(async (pageNum = 1, searchName = '') => {
    if (!token) {
      Toast.show({ type: 'error', text1: 'Authentication token not found' });
      setLoadingDropDown(false);
      return;
    }
    const requestId = ++dropdownRequestId.current;
    setLoadingDropDown(true);
    const url = getTourUserListUrl(pageNum, searchName);
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error(`Failed to fetch users (${response.status})`);

      const json = await response.json();
      const normalized = normalizeUserListResponse(json);
      const dropdownUsers = normalizeUserOptions(json);

      if (!normalized.successful) {
        throw new Error(normalized.message);
      }

      if (requestId !== dropdownRequestId.current) return;

      if (pageNum === 1) {
        const options = [{ label: 'All', value: 'all' }, ...dropdownUsers];
        setAllUserOptions(options);
        setUsersSelect(options);
      } else {
        setUsersSelect(prev => mergeUniqueUsers(prev, dropdownUsers));
      }

      setHasMoreDropDown(pageNum < normalized.lastPage);
      setDropDownpage(pageNum);
    } catch (err: any) {
      if (requestId !== dropdownRequestId.current) return;
      console.error('User fetch error:', err);
      Toast.show({ type: 'error', text1: err?.message || 'Could not load users' });
    } finally {
      if (requestId === dropdownRequestId.current) setLoadingDropDown(false);
    }
  }, [token, getTourUserListUrl]);

  const clearAllFilters = () => {
    setHasShowDropDown(false);
    resetTourUserList();
    fetchUsers(1);
    fetchUsersDataSelect(1);
  };

  // Fetch users on mount.
  useEffect(() => {
    fetchUsers(1);
    fetchUsersDataSelect(1);
  }, [fetchUsers, fetchUsersDataSelect]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchUsers(page + 1);
    }
  }, [loading, hasMore, page, fetchUsers]);
  const loadMoreDropdown = useCallback(() => {
    if (!loadingDropDown && hasMoreDropDown) {
      fetchUsersDataSelect(dropDownpage + 1, userSearchText);
    }
  }, [loadingDropDown, hasMoreDropDown, dropDownpage, userSearchText, fetchUsersDataSelect]);


  const renderItem: any = useCallback((item: any) => {
    const itemD = item?.item
    const index = item?.index
    console.log(itemD, 'itemDitemDitemD');
    return (
      <View style={[styles.listItem, index % 2 === 0 && { backgroundColor: 'rgba(255, 255, 255, 0.6)' }, styles.row]}>
        <View style={{ flex: 1 }}>
          <AppText color='black' size={16} family='InterRegular' opacity={0.8}>{itemD?.label}</AppText>
        </View>
        <View style={[styles.row, { gap: 9 }]}>
          <Pressable style={[styles.iconView, styles.center]} onPress={() => navigation.navigate('CreatePlan', { item: itemD?.value })}>
            <CreateIcon />
          </Pressable>
          <Pressable style={[styles.iconView, styles.center]} onPress={() => {
            navigation.navigate('UserTourList', { item: itemD })
          }}>
            <EyeIcon />
          </Pressable>
        </View>
      </View>
    )
  }, [navigation])

  return (
    <View style={[styles.container, ]}> 
      <View style={styles.container}>

        <View style={styles.container}>
          <View style={[styles.container, { paddingHorizontal: rw(19) }]} >

            <View style={[styles.row, { justifyContent: 'space-between', marginTop: 16 }]}>
              <AppText size={15} color="black" family="InterBold">Filters</AppText>
              {selectedUserId && (
                <Pressable onPress={clearAllFilters} style={styles.clearAllButton}>
                  <AppText color="#EF4444" size={13} family="InterMedium">Clear</AppText>
                </Pressable>
              )}
            </View>

            <View style={[styles.row, { gap: 10, marginVertical: 20 }]}>
              <Pressable style={[styles.dateTimeBox, styles.row, { justifyContent: 'space-between', flex: 1 }]}
                onPress={() => {
                  setUsersSelect(allUserOptions)
                  setUserSearchText('')
                  setHasShowDropDown(true)
                }}>
                <View style={{ justifyContent: 'center' }}>
                  <AppText size={14} color="#718096" family="InterRegular">
                    {selectedUserName}
                  </AppText>
                </View>
                <ArrowDownIcon />
              </Pressable>
            </View>
            {hasShowDropDown && (
              <>
                <TouchableWithoutFeedback
                  onPress={() => {
                    setHasShowDropDown(false)
                    setUserSearchText('')
                    setUsersSelect(allUserOptions)
                    Keyboard.dismiss()
                  }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0
                    }}
                  />
                </TouchableWithoutFeedback>
                <View style={[styles.listContainer, shadowStyle]}>

                  <View style={{ marginVertical: 16, marginHorizontal: 10 }}>
                    <TextInput
                      style={{
                        borderWidth: 1,
                        borderColor: '#ddd',
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        fontSize: 16,
                        backgroundColor: '#f9f9f9',
                        fontFamily: fonts.InterMedium,
                      }}
                      placeholder="Search user..."
                      value={userSearchText}
                      onChangeText={(text) => {
                        setUserSearchText(text)
                        setDropDownpage(1)
                        const search = text.trim().toLowerCase()
                        setUsersSelect(search
                          ? allUserOptions.filter(user => user.label.toLowerCase().includes(search))
                          : allUserOptions)
                      }}
                    />
                  </View>

                  <FlatList

                    data={usersSelect}
                    keyExtractor={(item, index) =>
                      `${item?.value || index}`
                    }
                    renderItem={({ item }) => (
                      <Pressable
                        style={[
                          styles.innerContainer,
                          selectedUserId === item.value && {
                            backgroundColor: '#E6F0FF'
                          }
                        ]}
                        onPress={() => {
                          setHasShowDropDown(false)
                          setUserSearchText('')
                          setPage(1)
                          mainRequestId.current += 1
                          setLoading(false)

                          if (item.value === 'all') {
                            setSelectedUserId(null)
                            setSelectedUserName('Select User')
                            setUsers([])
                            setHasMore(true)
                            fetchUsers(1)
                          } else {
                            setSelectedUserId(item.value)
                            setSelectedUserName(item.label)
                            setUsers([])
                            setHasMore(true)
                            fetchUsers(1, String(item.value))
                          }
                        }}
                      >

                        <View
                          style={{ marginHorizontal: rw(10) }}
                        >
                          <AppText
                            color={selectedUserId === item.value ? colors.blue : 'black'} size={16} family='InterRegular' opacity={0.8}>
                            {item.label}
                          </AppText>

                        </View>
                      </Pressable>
                    )}

                    onEndReached={loadMoreDropdown}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={
                      loadingDropDown ? (
                        <ActivityIndicator
                          size="large"
                          color={colors.blue}
                        />
                      ) : null
                    }
                    showsVerticalScrollIndicator={false}
                  />
                </View>

              </>
            )}


            <FlatList
              data={users}
              keyExtractor={(item) => String(item?.value)}
              onScroll={() => {
                if (hasShowDropDown) {
                  setHasShowDropDown(false);
                  setUserSearchText('')
                }
              }}
              scrollEventThrottle={16}
              ListEmptyComponent={
                loading ? <View style={{ flex: 1, marginTop: rw(50) }}>
                  <ActivityIndicator size="large" color={colors.blue} />
                </View> : (
                  <AppText size={16} color="gray" align="center" style={{ marginTop: rw(50) }}>
                    No users found
                  </AppText>
                )
              }
              ListFooterComponent={
                loading && page > 1 ? (
                  <ActivityIndicator size='large' color={colors.blue} style={{ marginVertical: rw(20) }} />
                ) : (
                  <View style={{height:50}} />
                )
              }
              onEndReached={loadMore}
              onEndReachedThreshold={0.5}
              renderItem={renderItem} />

            <View style={{ height: 30 }} />
            {
              hasShowDropDown && (
                <TouchableWithoutFeedback
                  onPress={() => {
                    setHasShowDropDown(false)
                    setUserSearchText('')
                    Keyboard.dismiss()
                  }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0
                    }}
                  />
                </TouchableWithoutFeedback>
              )
            }

          </View>
        </View>
      </View>

    </View>
  )
}

export default TourPlanPage
