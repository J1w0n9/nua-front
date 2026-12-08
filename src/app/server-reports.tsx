import { useCallback, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStageRouter } from '@/hooks/useStageRouter';
import { getGameReport, getReports, type GameOverview, type GameReport, type ReportStatus } from '@/api/reports';
import { ITEM_NAMES, type ItemKind } from '@/games/fruitstore/game';
import type { PlayGame } from '@/api/plays';
import { FONT } from '@/theme';

const STATUS_LABEL: Record<ReportStatus, string> = { good: '잘함', check: '확인 필요', stuck: '막힘' };
const STATUS_COLOR: Record<ReportStatus, string> = { good: '#21BDB7', check: '#F2A93B', stuck: '#E5534B' };

const percent = (rate: number | null) => rate === null ? '—' : `${Math.round(rate * 100)}%`;
const minutes = (seconds: number) => seconds < 60 ? `${seconds}초` : `${Math.round(seconds / 60)}분`;

function Label({ children, large = false, soft = false }: { children: ReactNode; large?: boolean; soft?: boolean }) {
  return <Text style={[styles.text, large && styles.title, soft && { color: '#55778B' }]}>{children}</Text>;
}

function Action({ children, onPress, secondary = false }: { children: ReactNode; onPress: () => void; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, secondary && { backgroundColor: '#E1F5FA' }, pressed && { opacity: .5 }]}>
    <Text style={[styles.buttonText, secondary && { color: '#14547D' }]}>{children}</Text>
  </Pressable>;
}

function Badge({ status }: { status: ReportStatus | null }) {
  if (!status) return null;
  return <Text style={[styles.badge, { backgroundColor: STATUS_COLOR[status] }]}>{STATUS_LABEL[status]}</Text>;
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Label soft>{label}</Label></View>;
}

const MART_STEPS = [['meaning', '뜻'], ['sound', '소리'], ['assemble', '조립']] as const;
const itemName = (kind: string) => ITEM_NAMES[kind as ItemKind] ?? kind;

function StuckView({ stuck }: { stuck: GameReport['stuck'] }) {
  switch (stuck.game) {
    case 'repairman':
      if (!stuck.pieces.length) return <Label soft>확인이 필요한 단계가 없어요.</Label>;
      return <>{stuck.pieces.map((piece) => <View key={`${piece.stage_key}-${piece.piece_key}`} style={styles.historyRow}>
        <View style={{ flex: 1 }}>
          <Label>{piece.stage_key}단계 / {piece.piece_label}</Label>
          <Label soft>시도 {piece.attempts}회 / 잡고 있던 시간 {piece.hold_seconds}초 / 회전 {piece.rotations}회 / 뒤집기 {piece.flips}회</Label>
        </View>
        <Badge status={piece.status} />
      </View>)}</>;
    case 'mart':
      if (!stuck.strips.length && !stuck.confused_pairs.length) return <Label soft>확인이 필요한 단어가 없어요.</Label>;
      return <>
        {stuck.strips.map((strip) => <View key={strip.word} style={styles.historyRow}>
          <Label>{strip.word}</Label>
          <View style={[styles.row, { flex: 1 }]}>{MART_STEPS.map(([key, label]) => <View key={key} style={styles.row}><Label soft>{label}</Label><Badge status={strip[key]} /></View>)}</View>
          {strip.wrong_answer && <Label soft>만든 모양: {strip.wrong_answer}</Label>}
        </View>)}
        {stuck.confused_pairs.length > 0 && <Label>헷갈린 글자: {stuck.confused_pairs.map((pair) => `${pair.pair} ${pair.count}번`).join(', ')}</Label>}
      </>;
    case 'fruitstore':
      if (!stuck.orders.length) return <Label soft>틀린 주문이 없어요.</Label>;
      return <>
        {stuck.orders.map((order, index) => <View key={index} style={styles.historyRow}>
          <View style={{ flex: 1 }}>
            <Label>{order.stage_key}단계: 주문 {order.ordered_total}개, 건넨 것 {order.delivered_total}개 ({order.error > 0 ? `${order.error}개 많음` : `${-order.error}개 적음`})</Label>
            <Label soft>담은 묶음: {order.delivered_bundles.map((bundle) => `${itemName(bundle.kind)} ${bundle.count}개`).join(', ')}</Label>
          </View>
        </View>)}
        {stuck.error_types.length > 0 && <Label>틀린 유형: {stuck.error_types.map((type) => `${type.label} ${type.count}번`).join(', ')}</Label>}
      </>;
  }
}

function GameReportView({ report }: { report: GameReport }) {
  const { summary } = report;
  return <View style={styles.panel}>
    <Label large>{report.title} 리포트</Label>
    <View style={styles.row}>
      <Stat value={`${summary.progress.cleared}/${summary.progress.total}`} label="깬 단계" />
      <Stat value={percent(summary.first_try_rate)} label="첫 시도 정답률" />
      <Stat value={minutes(summary.total_play_seconds)} label="플레이 시간" />
    </View>

    {report.ladder && <>
      <Label large>단계</Label>
      <View style={styles.row}>{report.ladder.map((step) => <Text key={step.key} style={[styles.chip, step.state === 'cleared' && { backgroundColor: '#C9F0EE' }, step.state === 'current' && { backgroundColor: '#FFE9B8' }]}>{step.title}</Text>)}</View>
    </>}

    {report.corners && <>
      <Label large>코너</Label>
      {report.corners.map((corner) => <Label key={corner.corner}>{corner.title}: {corner.recovered}/{corner.total}</Label>)}
    </>}

    <Label large>단계별 기록</Label>
    {report.stages.length === 0 ? <Label soft>아직 기록이 없어요.</Label> : report.stages.map((stage) => <View key={stage.stage_key} style={styles.historyRow}>
      <View style={{ flex: 1 }}>
        <Label>{stage.title}</Label>
        <Label soft>첫 시도 {percent(stage.first_try_rate)} / 시도 {stage.attempts}회 / {minutes(stage.duration_seconds)}</Label>
        {!!stage.comment && <Label soft>{stage.comment}</Label>}
      </View>
      <Badge status={stage.status} />
    </View>)}

    {report.charts.map((chart) => <View key={chart.key} style={{ gap: 6 }}>
      <Label large>{chart.title}</Label>
      {chart.insufficient_data ? <Label soft>기록이 더 모이면 보여드려요.</Label> : chart.points.map((point) => <View key={point.label} style={styles.row}>
        <Label>{point.label}: {point.value}{chart.unit}</Label>
        <Badge status={point.status} />
      </View>)}
    </View>)}

    <Label large>막힌 곳</Label>
    <StuckView stuck={report.stuck} />

    {report.strengths.length > 0 && <>
      <Label large>잘한 점</Label>
      {report.strengths.map((text) => <Label key={text}>• {text}</Label>)}
    </>}
    {report.cause && <>
      <Label large>막힌 이유</Label>
      <Label>{report.cause}</Label>
    </>}
    {report.activities.length > 0 && <>
      <Label large>집에서 해볼 활동</Label>
      {report.activities.map((text) => <Label key={text}>• {text}</Label>)}
    </>}
  </View>;
}

// Shows the backend's report for this device so the play-record connection can be checked end to end.
export default function ServerReportsScreen() {
  const { back } = useStageRouter();
  const [games, setGames] = useState<GameOverview[] | null>(null);
  const [report, setReport] = useState<GameReport | null>(null);
  const [error, setError] = useState('');

  const loadOverview = useCallback(() => {
    setError('');
    getReports().then((overview) => setGames(overview.games)).catch(() => setError('서버에 연결하지 못했어요. 백엔드가 켜져 있는지 확인해 주세요.'));
  }, []);

  useFocusEffect(useCallback(() => {
    setReport(null);
    loadOverview();
  }, [loadOverview]));

  const open = (game: PlayGame) => {
    setError('');
    getGameReport(game).then(setReport).catch(() => setError('리포트를 불러오지 못했어요.'));
  };

  return <View style={{ flex: 1, backgroundColor: '#008ECD' }}>
    <Stack.Screen options={{ headerShown: false }} />
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.row}>
          <Action secondary onPress={report ? () => setReport(null) : back}>{report ? '← 게임 목록' : '← 뒤로'}</Action>
          <Action secondary onPress={report ? () => open(report.game) : loadOverview}>새로고침</Action>
        </View>
        {!!error && <View style={styles.panel}><Label>{error}</Label></View>}
        {report ? <GameReportView report={report} /> : games === null ? <ActivityIndicator color="#FFFFFF" /> : <View style={styles.row}>
          {games.map((game) => <View key={game.game} style={[styles.panel, { flex: 1, minWidth: 240 }]}>
            <Label large>{game.title}</Label>
            {game.played ? <>
              <Label>깬 단계 {game.progress.cleared}/{game.progress.total}</Label>
              <Label soft>첫 시도 정답률 {percent(game.first_try_rate)}</Label>
            </> : <Label soft>아직 플레이 기록이 없어요.</Label>}
            <Action onPress={() => open(game.game)}>리포트 보기</Action>
          </View>)}
        </View>}
      </ScrollView>
    </SafeAreaView>
  </View>;
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 18 },
  panel: { backgroundColor: '#F0FCFFF5', borderColor: '#FFFFFF', borderWidth: 3, borderRadius: 28, padding: 22, gap: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
  text: { fontFamily: FONT, color: '#153D6A', fontSize: 17, lineHeight: 25 },
  title: { fontSize: 24, lineHeight: 32 },
  button: { backgroundColor: '#087FA8', borderRadius: 20, minHeight: 48, paddingHorizontal: 20, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: FONT, color: '#FFFFFF', fontSize: 17 },
  stat: { flexGrow: 1, minWidth: 120, backgroundColor: '#DFF5F6', borderRadius: 18, padding: 16, gap: 5 },
  statValue: { fontFamily: FONT, color: '#153D6A', fontSize: 28 },
  historyRow: { flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#CBE6EE', paddingTop: 10 },
  chip: { fontFamily: FONT, color: '#153D6A', backgroundColor: '#E8F1F5', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, overflow: 'hidden' },
  badge: { fontFamily: FONT, color: '#FFFFFF', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' }
});
