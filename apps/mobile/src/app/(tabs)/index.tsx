import { homeCards, yallaPicks } from '@yalla/shared';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

import { Art } from '../../components/Art';
import { Text } from '../../components/Text';
import { Card, styles } from '../../components/ui';
import { colors, space, TAB_BAR_SPACE } from '../../theme';

const heading = { fontSize: 15, fontWeight: '700', color: colors.ink } as const;
const line = [styles.muted, { fontSize: 13, marginTop: 4 }];

export default function Home() {
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ gap: 14, padding: space.screen, paddingBottom: TAB_BAR_SPACE }}
    >
      {[homeCards.slice(0, 2), homeCards.slice(2)].map((pair) => (
        <View key={pair[0]!.title} style={{ flexDirection: 'row', gap: 14 }}>
          {pair.map((c) => (
            <Pressable
              key={c.title}
              accessibilityRole="button"
              accessibilityLabel={`${c.title}. ${c.line}`}
              onPress={() => router.push(c.to)}
              style={{ flex: 1 }}
            >
              <Card style={{ height: 150 }}>
                <Text display style={heading}>
                  {c.title.toUpperCase()}
                </Text>
                <Text style={[line, { maxWidth: 96 }]}>{c.line}</Text>
                <Art name={c.art} width={110} height={100} style={{ right: 0, bottom: 0 }} />
              </Card>
            </Pressable>
          ))}
        </View>
      ))}
      <Card style={{ height: 112 }}>
        <Text display style={heading}>
          WEEKEND GETAWAYS
        </Text>
        <Text style={[line, { maxWidth: 160 }]}>Quick trips this Sat and Sun</Text>
        <Art name="weekend" width={130} height={104} style={{ right: 10, bottom: 0 }} />
      </Card>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 10,
          padding: 14,
          borderRadius: 20,
          backgroundColor: colors.timePill,
        }}
      >
        <View style={{ flexBasis: '45%', flexGrow: 1, justifyContent: 'center' }}>
          <Text
            display
            accessibilityRole="header"
            style={{ fontSize: 24, fontWeight: '700', color: colors.brandInk, textAlign: 'center' }}
          >
            Yalla Picks
          </Text>
        </View>
        {yallaPicks.map((pick) => (
          <View
            key={pick.title}
            style={{
              flexBasis: '45%',
              flexGrow: 1,
              minHeight: 104,
              padding: 16,
              borderRadius: 14,
              backgroundColor: colors.surface,
            }}
          >
            <Text display style={heading}>
              {pick.title.toUpperCase()}
            </Text>
            <Text style={line}>{pick.line}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
