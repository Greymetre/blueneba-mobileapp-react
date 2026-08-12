import React, {useState} from 'react';
import {ActivityIndicator, View, Pressable, Linking, Platform} from 'react-native';
import FastImage from 'react-native-fast-image';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { styles } from './styles';
import AppText from '../../components/AppText/AppText';
import { colors } from '../../utils/Colors';

const DEFAULT_STORE_URL =
  Platform.OS === 'android'
  ? 'https://play.google.com/store/apps/details?id=com.fieldkonnect.indicsolar'
  : 'https://apps.apple.com/us/search?term=FieldKonnect%20IndicSolar';

type Props = {storeUrl?: string | null; onRetry?: () => Promise<void>};

const ForceUpdateScreen = ({storeUrl, onRetry}: Props) => {
  const [checking, setChecking] = useState(false);

  const handleUpdate = async () => {
    try {
      await Linking.openURL(storeUrl || DEFAULT_STORE_URL);
    } catch (error) {
      console.log('Play Store open error:', error);
    }
  };

  const handleRetry = async () => {
    if (!onRetry || checking) return;
    setChecking(true);
    try { await onRetry(); } finally { setChecking(false); }
  };

  return (
    <View style={styles.container}>
      <KeyboardAwareScrollView
        contentContainerStyle={styles.container}
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        bottomOffset={50}
      >
        {/* Logo */}
        <View style={[styles.logoView, styles.center]}>
          <FastImage
            style={styles.logo}
            resizeMode="contain"
            source={require('../../assets/images/FieldKonnectLogo.png')}
          />
        </View>

        {/* Main Container */}
        <View style={[styles.container, styles.subContainer]}>

          {/* Title */}
          <AppText
            color="#111111"
            family="InterSemiBold"
            align="center"
            size={26}
          >
            Update Required
          </AppText>

          <View style={{ height: 12 }} />

          {/* Message */}
          <AppText
            color="#515151"
            family="InterRegular"
            align="center"
            size={16}
            lineHeight={27}
          >
            A new version of FieldKonnect IndicSolar is now available.
            {'\n\n'}
            Please update the app to continue using the latest features,
            improvements, and security updates.
          </AppText>

          <View style={{ height: 40 }} />

          {/* Update Button */}
          <Pressable
            style={[
              styles.buttonView,
              {
                backgroundColor: colors.blue,
                alignSelf: 'center',
                width:"80%"
              },
            ]}
            onPress={handleUpdate}
          >
            <AppText
              color="white"
              family="InterBold"
              size={16}
            >
              Update Now
            </AppText>
          </Pressable>

          <Pressable onPress={handleRetry} disabled={checking} style={{alignSelf: 'center', marginTop: 22, padding: 10}}>
            {checking
              ? <ActivityIndicator size="small" color={colors.blue} />
              : <AppText color={colors.blue} family="InterSemiBold" size={14}>I’ve updated — check again</AppText>}
          </Pressable>

        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default ForceUpdateScreen;
