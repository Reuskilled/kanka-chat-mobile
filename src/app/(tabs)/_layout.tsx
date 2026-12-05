import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VoiceBar } from '@/components/VoiceUI';
import { NelerYeniAuto } from '@/components/NelerYeni';
import { C, F } from '@/lib/theme';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { isUnread, useKanka } from '@/lib/kanka';
import { KankaTabBar, TAB_H } from '@/components/KankaTabBar';

// Yuva ilk sekmede durur ama uygulama yine Sunucular'da açılır
export const unstable_settings = { initialRouteName: 'index' };

export default function TabsLayout() {
  const me = useKanka(s => s.me);
  const dmNew = useKanka(s => s.dms.filter(d => !d.req && isUnread(s, d.id)).length);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
    <Tabs
      tabBar={p => <KankaTabBar {...p} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: C.bg },
        tabBarStyle: { backgroundColor: C.bgDeep, borderTopColor: C.line, height: 72, paddingTop: 8 },
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontFamily: F.heavy, fontSize: 11.5 },
        tabBarBadgeStyle: { backgroundColor: C.danger, fontFamily: F.black, fontSize: 10 },
      }}
    >
      <Tabs.Screen name="yuva" options={{ title: 'Yuva', tabBarIcon: ({ color }) => <Icon name="sparkle" color={color} size={24} /> }} />
      <Tabs.Screen name="index" options={{ title: 'Sunucular', tabBarIcon: ({ color }) => <Icon name="home" color={color} size={24} /> }} />
      <Tabs.Screen name="mesajlar" options={{ title: 'Mesajlar', tabBarBadge: dmNew ? (dmNew > 9 ? '9+' : dmNew) : undefined, tabBarIcon: ({ color }) => <Icon name="chat" color={color} size={24} /> }} />
      <Tabs.Screen name="bildirimler" options={{ title: 'Bildirimler', tabBarIcon: ({ color }) => <Icon name="bell" color={color} size={24} /> }} />
      <Tabs.Screen name="profil" options={{ title: 'Sen', tabBarIcon: ({ focused }) => (me ? <Avatar name={me} size={26} ring={focused ? C.accent : undefined} /> : <Icon name="users" />) }} />
    </Tabs>
    <VoiceBar bottom={TAB_H + 1 + insets.bottom + 8} />
    {!!me && <NelerYeniAuto />}
    </View>
  );
}
