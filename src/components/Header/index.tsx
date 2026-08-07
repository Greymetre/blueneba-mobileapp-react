import { View, Text, StyleSheet, Pressable, StatusBar } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../utils/Colors';
import { rw } from '../../utils/responsive';
import { BackIcon } from '../../assets/svgs/SvgsFile';
import AppText from '../AppText/AppText';
import { getHeaderTitle } from '@react-navigation/elements';
import { shadowStyle } from '../../utils/typography';

const CustomHeader = ({ navigation, route, options, back }: any) => {
  const title = getHeaderTitle(options, route.name);

  const handleBack = () => {
    // During a customer visit, leaving Customer Details must return to Home.
    // Opening Customers again will restore the visit through legacy getCheckin.
    if (route.name === 'CustomerDetails' && route?.params?.activeCheckin) {
      navigation.navigate('BottomTab', { screen: 'Home' });
      return;
    }

    // TaskTab is a root tab, so goBack() can be a no-op depending on tab history.
    if (route.name === 'TaskTab') {
      navigation.navigate('Home');
      return;
    }

    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    // Stack screens such as LeadKonnect may be restored without back history.
    navigation.navigate('BottomTab');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={"dark-content"}
      />
      <View style={[styles.mainView, styles.row, shadowStyle]}>
        <Pressable onPress={handleBack} hitSlop={12}>
          <BackIcon />
        </Pressable>
        <View style={styles.titleView}>
          <AppText size={18} color='black' family='InterMedium' opacity={0.8}>{title}</AppText>
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white
  },
  mainView: {
    height: 64,
    width: "100%",
    paddingHorizontal: rw(20),
    backgroundColor: 'white'
  },
  row: {
    flexDirection: 'row',
    alignItems: "center"
  },
  titleView: {
    paddingLeft: rw(15)
  },
});

export default CustomHeader
