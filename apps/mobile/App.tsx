import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Easing, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from './src/theme/colors';
import AnimatedLogo from './src/components/AnimatedLogo';
import HomeScreen from './src/screens/HomeScreen';
import ArenaScreen from './src/screens/ArenaScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import Svg, { Path } from 'react-native-svg';

const Tab = createBottomTabNavigator();

interface TabIconProps {
  name: string;
  focused: boolean;
}

function TabIcon({ name, focused }: TabIconProps) {
  const color = focused ? colors.primary : colors.textSecondary;
  const size = 24;

  switch (name) {
    case 'Home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M3 12L12 3L21 12" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M5 10V20H19V10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'Arena':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2L2 7V17L12 22L22 17V7L12 2Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M2 7L12 12L22 7" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M12 12V21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'Practice':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M4 19.5A2.5 2.5 0 016.5 17H20" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <Path d="M6.5 2H20V20H6.5A2.5 2.5 0 014 17.5V4.5A2.5 2.5 0 016.5 2Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'Profile':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M20 21V19C20 16.8 18.2 15 16 15H8C5.8 15 4 16.8 4 19V21" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <Path d="M12 11C14.2 11 16 9.2 16 7C16 4.8 14.2 3 12 3C9.8 3 8 4.8 8 7C8 9.2 9.8 11 12 11Z" stroke={color} strokeWidth="2" />
        </Svg>
      );
    case 'Settings':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" stroke={color} strokeWidth="2" />
          <Path d="M19.4 15C19.2 15.3 19.1 15.6 19.2 15.9L20.3 17.4C20.6 17.9 20.5 18.5 20.1 18.9L18.9 20.1C18.5 20.5 17.9 20.6 17.4 20.3L15.9 19.2C15.6 19.1 15.3 19.2 15 19.4C14.7 19.6 14.5 19.8 14.2 19.9L13.5 21.5C13.3 22 12.9 22.2 12.4 22.2H11.6C11.1 22.2 10.7 22 10.5 21.5L9.8 19.9C9.5 19.8 9.3 19.6 9 19.4C8.7 19.2 8.4 19.1 8.1 19.2L6.6 20.3C6.1 20.6 5.5 20.5 5.1 20.1L3.9 18.9C3.5 18.5 3.4 17.9 3.7 17.4L4.8 15.9C4.9 15.6 4.8 15.3 4.6 15C4.4 14.7 4.2 14.5 4.1 14.2L2.5 13.5C2 13.3 1.8 12.9 1.8 12.4V11.6C1.8 11.1 2 10.7 2.5 10.5L4.1 9.8C4.2 9.5 4.4 9.3 4.6 9C4.8 8.7 4.9 8.4 4.8 8.1L3.7 6.6C3.4 6.1 3.5 5.5 3.9 5.1L5.1 3.9C5.5 3.5 6.1 3.4 6.6 3.7L8.1 4.8C8.4 4.9 8.7 4.8 9 4.6C9.3 4.4 9.5 4.2 9.8 4.1L10.5 2.5C10.7 2 11.1 1.8 11.6 1.8H12.4C12.9 1.8 13.3 2 13.5 2.5L14.2 4.1C14.5 4.2 14.7 4.4 15 4.6C15.3 4.8 15.6 4.9 15.9 4.8L17.4 3.7C17.9 3.4 18.5 3.5 18.9 3.9L20.1 5.1C20.5 5.5 20.6 6.1 20.3 6.6L19.2 8.1C19.1 8.4 19.2 8.7 19.4 9C19.6 9.3 19.8 9.5 19.9 9.8L21.5 10.5C22 10.7 22.2 11.1 22.2 11.6V12.4C22.2 12.9 22 13.3 21.5 13.5L19.9 14.2C19.8 14.5 19.6 14.7 19.4 15Z" stroke={color} strokeWidth="2" />
        </Svg>
      );
    default:
      return null;
  }
}

function SplashScreen() {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.8)).current;
  const textFade = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(textFade, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={splashStyles.container}>
      <Animated.View
        style={[
          splashStyles.logoWrap,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <AnimatedLogo size={100} />
      </Animated.View>
      <Animated.Text style={[splashStyles.title, { opacity: textFade }]}>
        TypeQuest
      </Animated.Text>
      <Animated.Text style={[splashStyles.subtitle, { opacity: textFade }]}>
        Type. Compete. Conquer.
      </Animated.Text>
    </View>
  );
}

const splashStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    marginBottom: 20,
  },
  title: {
    fontSize: 42,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 3,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    letterSpacing: 5,
    textTransform: 'uppercase',
    marginTop: 8,
  },
});

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = await AsyncStorage.getItem('tq_token');
        setIsAuthenticated(!!token);
      } catch {
        setIsAuthenticated(false);
      }
    };

    const init = async () => {
      await checkAuth();
      setTimeout(() => {
        setShowSplash(false);
        setIsLoading(false);
      }, 2500);
    };

    init();
  }, []);

  if (showSplash || isLoading) {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <SplashScreen />
      </>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <NavigationContainer
        theme={{
          dark: true,
          colors: {
            primary: colors.primary,
            background: colors.background,
            card: colors.background,
            text: colors.text,
            border: colors.border,
            notification: colors.accent,
          },
        }}
      >
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarStyle: {
              backgroundColor: '#0d0d20',
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingBottom: 8,
              paddingTop: 8,
              height: 64,
            },
            tabBarLabelStyle: {
              fontSize: 10,
              fontWeight: '700',
              letterSpacing: 0.5,
            },
            headerShown: false,
          })}
        >
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Arena" component={ArenaScreen} />
          <Tab.Screen name="Practice" component={PracticeScreen} />
          <Tab.Screen name="Profile" component={ProfileScreen} />
          <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
