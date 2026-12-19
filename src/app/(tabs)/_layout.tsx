/**
 * 底部导航：五个入口，和 Web 端导航一一对应（Flutter 端同样是底部 Tab）。
 * 用 JS Tabs：Web 预览和真机表现一致，验收时看到的就是真机上的样子。
 */
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBlogTheme } from '@/theme/theme';
import { FONT } from '@/theme/tokens';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function makeTabIcon(active: IconName, inactive: IconName, indicator: string) {
  return function TabIcon({
    focused,
    color,
  }: {
    focused: boolean;
    color: ColorValue;
  }) {
    return (
      <View
        style={[
          styles.indicator,
          { backgroundColor: focused ? indicator : 'transparent' },
        ]}>
        <Ionicons
          name={focused ? active : inactive}
          size={22}
          color={color as string}
        />
      </View>
    );
  };
}

export default function TabsLayout() {
  const { colors } = useBlogTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.paper,
          borderTopColor: colors.rule,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
          shadowOpacity: 0,
          height: 64 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 4,
        },
        tabBarLabelStyle: {
          fontFamily: FONT,
          fontSize: 11,
          fontWeight: '600',
          color: colors.muted,
          letterSpacing: 0.2,
        },
        sceneStyle: { backgroundColor: colors.paper },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarIcon: makeTabIcon('home', 'home-outline', colors.paperAlt),
        }}
      />
      <Tabs.Screen
        name="articles"
        options={{
          title: '文章',
          tabBarIcon: makeTabIcon('reader', 'reader-outline', colors.paperAlt),
        }}
      />
      <Tabs.Screen
        name="projects"
        options={{
          title: '项目',
          tabBarIcon: makeTabIcon('folder-open', 'folder-open-outline', colors.paperAlt),
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: '关于',
          tabBarIcon: makeTabIcon('information-circle', 'information-circle-outline', colors.paperAlt),
        }}
      />
      <Tabs.Screen
        name="mine"
        options={{
          title: '我的',
          tabBarIcon: makeTabIcon('person', 'person-outline', colors.paperAlt),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  indicator: {
    width: 64,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
