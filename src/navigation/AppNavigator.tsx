import React from "react";
import { Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import {
  createStackNavigator,
  CardStyleInterpolators,
} from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Home, Search, PlusSquare, Heart, User } from "lucide-react-native";

import { useAuthStore } from "../store/useAuthStore";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import HomeScreen from "../screens/home/HomeScreen";
import CreatePostScreen from "../screens/post/CreatePostScreen";
import PostDetailScreen from "../screens/post/PostDetailScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";
import { Colors } from "../constants/Colors";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// ── Stack for Home Tab (so we can push ProfilePage and keep bottom bar) ──
const HomeStack = createStackNavigator();
const HomeStackScreen = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="HomeFeedMain" component={HomeScreen} />
    <HomeStack.Screen
      name="ProfilePage"
      component={ProfileScreen}
      options={{
        cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
      }}
    />
  </HomeStack.Navigator>
);

const AppTabs = ({ navigation }: any) => {
  const { isAuthenticated } = useAuthStore();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.text,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopWidth: 0.5,
          borderTopColor: Colors.border,
          ...(Platform.OS === "web" && {
            width: "100%",
            maxWidth: 600,
            alignSelf: "center",
            borderLeftWidth: 1,
            borderRightWidth: 1,
          }),
        },
        tabBarIcon: ({ color }) => {
          const iconSize = 24;
          if (route.name === "HomeFeed")
            return <Home color={color} size={iconSize} />;
          if (route.name === "Search")
            return <Search color={color} size={iconSize} />;
          if (route.name === "Add")
            return <PlusSquare color={color} size={iconSize} />;
          if (route.name === "Activity")
            return <Heart color={color} size={iconSize} />;
          if (route.name === "Profile")
            return <User color={color} size={iconSize} />;
          return null;
        },
      })}
    >
      {/* Use the nested HomeStack so we can push Profile seamlessly */}
      <Tab.Screen name="HomeFeed" component={HomeStackScreen} />

      <Tab.Screen name="Search" component={HomeScreen} />

      {/* "+" open CreatePost modal from root stack */}
      <Tab.Screen
        name="Add"
        component={HomeScreen}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            if (isAuthenticated) {
              navigation.navigate("CreatePost");
            } else {
              navigation.navigate("Login");
            }
          },
        })}
      />

      <Tab.Screen name="Activity" component={HomeScreen} />

      {/* Profile Tab intercepts tap and pushes ProfilePage to slide in */}
      <Tab.Screen
        name="Profile"
        component={HomeScreen} // dummy component
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            if (isAuthenticated) {
              navigation.navigate("HomeFeed", { screen: "ProfilePage" });
            } else {
              navigation.navigate("Login");
            }
          },
        })}
      />
    </Tab.Navigator>
  );
};

const linking = {
  prefixes: ["exp://", "https://insta-app.aacassandra.web.id"],
  config: {
    screens: {
      AppTabs: {
        path: "",
        screens: {
          HomeFeed: "",
          Search: "search",
          Activity: "activity",
          Profile: "profile",
        },
      },
      Login: "login",
      Register: "register",
      PostDetail: "post/:id",
      CreatePost: "create",
    },
  },
};

const AppNavigator = () => {
  const { isAuthenticated } = useAuthStore();
  const isWeb = Platform.OS === "web";

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {/* 
          Main App Tabs (HomeScreen): 
          - Always available on Web (so users can see posts without login).
          - Only available on Mobile if authenticated.
        */}
        {(isWeb || isAuthenticated) && (
          <Stack.Screen name="AppTabs" component={AppTabs} />
        )}

        {/* 
          Auth Screens: 
          - Only available if not authenticated.
          - On Mobile, since AppTabs is hidden when !isAuthenticated, 
            Login becomes the first screen (Root).
          - On Web, AppTabs is first, but Login is reachable via /login.
        */}
        {!isAuthenticated && (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}

        {/* 
          Private/Detail Screens:
          - Only available if authenticated.
        */}
        {isAuthenticated && (
          <>
            <Stack.Screen
              name="PostDetail"
              component={PostDetailScreen}
              options={{
                cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
              }}
            />
            <Stack.Screen
              name="CreatePost"
              component={CreatePostScreen}
              options={{
                presentation: "modal",
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
