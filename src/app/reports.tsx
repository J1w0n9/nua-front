import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStageRouter } from '@/hooks/useStageRouter';
import { StageBackdrop } from '@/components/StageBackdrop';
import { GAME_CHARACTERS } from '@/components/GameCharacter';
import { WalletBadge } from '@/components/WalletBadge';
import { Coin } from '@/games/fruitstore/PortraitArt';
import { buyLearningReport, useLearningStore } from '@/store/useLearningStore';
import { balance, completedTasks, comparison, GAME_IDS, GAME_INFO, hasNewRecords, REPORT_PRICE, summarize, type LearningGame, type LearningReport } from '@/learning/model';
import { FONT } from '@/theme';

const date = (value: number) => new Date(value).toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
function Label({ children, large = false, soft = false }: { children: ReactNode; large?: boolean; soft?: boolean }) {
  return <Text style={[styles.text, large && styles.title, soft && { color: '#55778B' }]}>{children}</Text>;
}
function Action({ children, onPress, disabled = false, secondary = false, label }: { children: ReactNode; onPress: () => void; disabled?: boolean; secondary?: boolean; label?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, secondary && { backgroundColor: '#E1F5FA' }, (disabled || pressed) && { opacity: .5 }]}><Text style={[styles.buttonText, secondary && { color: '#14547D' }]}>{children}</Text></Pressable>;
}
function Stat({ value, label }: { value: string | number; label: string }) { return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Label soft>{label}</Label></View>; }
function ReportDetails({ report }: { report: LearningReport }) {
  const info = GAME_INFO[report.game];
  const summary = summarize(report.tasks);
  const change = comparison(report.tasks);
  const latest = report.tasks.slice(-5).reverse();
  return <View testID="purchased-report" style={styles.panel}>
    <View style={styles.row}><Image source={GAME_CHARACTERS[report.game]} style={{ width: 90, height: 105 }} resizeMode="contain" /><View style={{ flex: 1, minWidth: 180 }}><Label large>{info.title} 학습 리포트</Label><Label soft>{date(report.purchasedAt)}에 보관한 기록</Label></View></View>
    <Label>{info.purpose}</Label>
    <View style={styles.row}><Stat value={summary.completed} label={`완료한 ${info.unit}`} /><Stat value={summary.rate === null ? '—' : `${summary.rate}%`} label="시도 정답률" /><Stat value={`${summary.firstTry}/${summary.completed}`} label="오답 없이 완료" /></View>
    <Label soft>시도 정답률은 정답 시도 ÷ 전체 판정 시도예요. 게임마다 판정 단위가 달라 서로의 점수를 비교하지 않아요.</Label>
    <Label large>어떤 활동을 해냈나요?</Label>
    {summary.skills.map(skill => <View key={skill.skill} style={{ gap: 8 }}>
      <View style={styles.row}><Label>{skill.skill}</Label><Label soft>{skill.correct} / {skill.attempts}회 정답</Label></View>
      <View accessibilityLabel={`${skill.skill}, ${skill.attempts}번 중 ${skill.correct}번 정답`} style={styles.track}><View style={{ height: 12, width: `${skill.correct / skill.attempts * 100}%`, borderRadius: 8, backgroundColor: '#21BDB7' }} /></View>
    </View>)}
    <Label>{summary.firstTry > 0 ? `${summary.firstTry}개의 ${info.unit}을 오답 없이 완료했어요.` : '다시 시도하면서 과제를 끝까지 완료했어요.'} {summary.attempts - summary.correct > 0 ? `정답이 아니었던 시도는 ${summary.attempts - summary.correct}회였어요.` : ''}</Label>
    <View style={styles.row}>
      <Stat value={summary.observations.retry} label={report.game === 'repairman' ? '다시 조립하기' : '재시도'} />
      {report.game !== 'repairman' && <Stat value={summary.observations.help} label={info.help} />}
      {report.game === 'fruitstore' && <><Stat value={summary.observations.merge} label="묶음 합치기" /><Stat value={summary.observations.split} label="묶음 나누기" /></>}
      {report.game === 'repairman' && <><Stat value={summary.observations.rotate} label="조각 회전" /><Stat value={summary.observations.flip} label="조각 뒤집기" /></>}
    </View>
    <Label soft>다시 보기와 다시 듣기는 학습을 돕는 행동이에요. 사용 횟수만으로 이해도나 독립 수행 여부를 판단하지 않아요.</Label>
    <Label large>이전과 달라진 점</Label>
    {change ? <>
      <Label>{change.level}의 직전 3회와 최근 3회를 비교했어요.</Label>
      <View style={styles.row}><Stat value={`${change.before.rate ?? 0}%`} label="직전 3회 시도 정답률" /><Stat value={`${change.after.rate ?? 0}%`} label="최근 3회 시도 정답률" /></View>
      <Label>{change.after.rate! > change.before.rate! ? '최근 세 과제에서는 정답 시도의 비율이 높아졌어요.' : change.after.rate! < change.before.rate! ? '최근 세 과제에서는 정답이 아닌 시도가 더 많았어요. 어려웠던 부분을 함께 살펴보세요.' : '두 구간의 정답 시도 비율이 같아요.'} 반복 연습이나 도움의 영향을 함께 고려해 주세요.</Label>
    </> : <Label>같은 난이도 조건의 완료 기록이 6개 모이면, 직전 3회와 최근 3회의 변화를 보여드려요. 지금은 향상 정도를 판단할 기록이 충분하지 않아요.</Label>}
    <Label large>최근 완료한 활동</Label>
    {latest.map(task => <View key={task.id} style={styles.historyRow}><View style={{ flex: 1 }}><Label>{task.title}</Label><Label soft>{task.level}</Label><Label soft>{date(task.finishedAt!)}</Label></View><Label>{task.checks.filter(c => !c.correct).length === 0 ? '오답 없이 완료' : '재시도 후 완료'}</Label></View>)}
    <Label large>함께 해보면 좋아요</Label>
    <Label>{report.game === 'fruitstore' ? '같은 종류의 물건을 두 묶음으로 놓고 합쳐 보세요. 일부를 옮긴 뒤 남은 수량도 아이가 직접 세어 보게 해주세요.' : report.game === 'repairman' ? '주변 물건의 모양을 찾아보고, 블록을 돌려 같은 모양을 만들어 보세요. 어디를 맞추었는지 아이가 가리켜 보게 해주세요.' : '게임에서 만난 단어를 생활 속 물건에서 찾아보세요. 소리를 듣고 물건을 고르거나, 글자를 이루는 자음과 모음을 함께 찾아보세요.'}</Label>
    <Label soft>이 리포트는 이 기기의 게임 활동 기록이에요. 발달 진단이나 또래와 비교한 표준화 점수가 아니에요.</Label>
    <Label soft>구매한 리포트는 이후 플레이와 별개로 그대로 보관돼요. 사용 코인: {report.spent.map(s => `${GAME_INFO[s.game].title} ${s.amount}`).join(', ')} (총 {report.cost}코인)</Label>
  </View>;
}

export default function ReportsScreen() {
  const { back, go } = useStageRouter();
  const data = useLearningStore(s => s.data);
  const saving = useLearningStore(s => s.pending > 0);
  const saveError = useLearningStore(s => s.error);
  const [unlocked, setUnlocked] = useState(false);
  const authorized = useRef(false);
  const [challenge, setChallenge] = useState<{ a: number; b: number } | null>(null);
  const [answer, setAnswer] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<LearningReport | null>(null);
  const [confirm, setConfirm] = useState<LearningGame | null>(null);
  const [busy, setBusy] = useState(false);
  const purchaseInFlight = useRef(false);
  const lock = useCallback(() => { authorized.current = false; setUnlocked(false); setChallenge(null); setAnswer(''); setSelected(null); setConfirm(null); setMessage(''); }, []);
  useFocusEffect(useCallback(() => { lock(); return lock; }, [lock]));
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state !== 'active') lock(); }); return () => sub.remove(); }, [lock]);
  useEffect(() => { if (!unlocked) return; const timer = setTimeout(lock, 5 * 60 * 1000); return () => clearTimeout(timer); }, [unlocked, lock]);
  const makeChallenge = () => { setChallenge({ a: 12 + Math.floor(Math.random() * 8), b: 6 + Math.floor(Math.random() * 4) }); setAnswer(''); };
  function verify() {
    if (challenge && /^\d+$/.test(answer) && Number(answer) === challenge.a * challenge.b) { authorized.current = true; setUnlocked(true); setMessage(''); setChallenge(null); }
    else { setMessage('답을 다시 확인해 주세요.'); makeChallenge(); }
  }
  async function buy(game: LearningGame) {
    if (!authorized.current || purchaseInFlight.current) return;
    purchaseInFlight.current = true; setBusy(true); setMessage('');
    try {
      const result = await buyLearningReport(game);
      if (!authorized.current) return;
      if (result.report) { setSelected(result.report); setConfirm(null); }
      else setMessage(result.reason === 'insufficient' ? '공통 지갑에 코인이 부족해요.' : '완료한 새 학습 기록이 필요해요.');
    } catch { if (authorized.current) setMessage('구매를 저장하지 못했어요. 코인 차감과 구매 내역을 다시 확인해 주세요.'); }
    finally { purchaseInFlight.current = false; setBusy(false); }
  }
  return <View style={{ flex: 1, backgroundColor: '#008ECD' }}>
    <Stack.Screen options={{ orientation: 'all' }} />
    <StageBackdrop />
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 1080, gap: 18 }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Action secondary onPress={back}>← 홈으로</Action>
            {unlocked && <Action secondary onPress={lock}>보호자 화면 잠그기</Action>}
            {unlocked && <Action secondary onPress={() => go('/server-reports')}>서버 리포트</Action>}
          </View>
          {!unlocked ? <View style={[styles.panel, { maxWidth: 520, width: '100%', alignSelf: 'center', alignItems: 'center' }]}>
            <Image source={GAME_CHARACTERS.mart} resizeMode="contain" style={{ width: 130, height: 155 }} />
            <Label large>보호자만 들어와 주세요</Label>
            <Label soft>아이의 학습 기록과 코인 사용을 확인하는 공간이에요.</Label>
            {!challenge ? <Pressable accessibilityRole="button" accessibilityLabel="보호자 확인, 1.5초 동안 누르기" delayLongPress={1500} onLongPress={makeChallenge} style={[styles.button, { alignSelf: 'stretch' }]}><Text style={styles.buttonText}>1.5초 동안 눌러 주세요</Text></Pressable> : <View style={{ alignSelf: 'stretch', gap: 16 }}>
              <Label>계산 결과를 입력해 주세요.</Label><Text testID="parent-challenge" style={styles.statValue}>{challenge.a} × {challenge.b} = ?</Text>
              <TextInput accessibilityLabel="보호자 확인 답" keyboardType="number-pad" value={answer} onChangeText={setAnswer} maxLength={4} onSubmitEditing={verify} style={styles.input} />
              <Action onPress={verify}>보호자 확인</Action>
            </View>}
            {!!message && <Label>{message}</Label>}
          </View> : <>
            <View style={styles.panel}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}><View><Label large>우리 아이의 배움 기록</Label><Label soft>작은 도전이 쌓이는 과정을 함께 살펴보세요.</Label></View><WalletBadge /></View>
              <View style={styles.row}>{GAME_IDS.map(game => <View key={game} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Label>{GAME_INFO[game].title}</Label><WalletBadge game={game} /></View>)}</View>
              <Label soft>게임별 잔액을 합친 공통 지갑으로 구매해요. 먼저 얻은 코인부터 사용하며, 게임 안의 잔액에도 반영돼요.</Label>
              <Label soft>이 기기와 브라우저에 저장돼요. 다른 기기로 이전되지 않으며, 앱 삭제나 브라우저 데이터 삭제 시 기록이 사라질 수 있어요.</Label>
            </View>
            {!!message && <View accessibilityRole="alert" style={styles.panel}><Label>{message}</Label></View>}
            {selected ? <>
              <Action secondary onPress={() => setSelected(null)}>← 리포트 목록</Action>
              <ReportDetails report={selected} />
            </> : <>
              <View style={styles.row}>{GAME_IDS.map(game => {
                const info = GAME_INFO[game]; const completed = completedTasks(data, game).length; const fresh = hasNewRecords(data, game); const owned = data.reports.filter(r => r.game === game).length;
                const incomplete = data.tasks.filter(t => t.game === game && t.finishedAt === undefined).length;
                return <View key={game} testID={`report-card-${game}`} style={[styles.panel, { flex: 1, minWidth: 240 }]}>
                  <Image source={GAME_CHARACTERS[game]} resizeMode="contain" style={{ width: 92, height: 110, alignSelf: 'center' }} />
                  <Label large>{info.title}</Label><Label>{info.purpose}</Label>
                  <Label>완료 기록 {completed}개 / 보관 리포트 {owned}개</Label>
                  {incomplete > 0 && <Label soft>완료 전 기록 {incomplete}개는 리포트에 포함하지 않아요.</Label>}
                  <Label soft>{info.unit} 완료마다 {info.reward}코인</Label>
                  <Action label={`${info.title} 리포트 구매, 10코인`} disabled={!fresh || balance(data) < REPORT_PRICE || saving || !!saveError} onPress={() => { setConfirm(game); setMessage(''); }}>리포트 구매  10코인</Action>
                  <Label soft>{!completed ? '이 게임의 학습 과제를 완료하면 구매할 수 있어요.' : !fresh ? '새 과제를 완료하면 다음 리포트를 구매할 수 있어요.' : balance(data) < REPORT_PRICE ? `${REPORT_PRICE - balance(data)}코인이 더 필요해요.` : '현재까지 완료한 활동을 한 장의 리포트로 보관해요.'}</Label>
                </View>;
              })}</View>
              {confirm && <View testID="report-purchase-confirm" style={[styles.panel, { borderColor: '#FFCE61' }]}>
                <View style={styles.row}><Coin size={40} /><Label large>{GAME_INFO[confirm].title} 리포트 구매</Label></View>
                <Label>공통 지갑에서 10코인을 사용할까요? 구매한 기록은 추가 코인 없이 언제든 다시 볼 수 있어요.</Label>
                <View style={styles.row}><Action disabled={busy || saving || !!saveError} onPress={() => { void buy(confirm); }}>{busy ? '보관하는 중…' : '10코인으로 구매 확정'}</Action><Action secondary disabled={busy} onPress={() => setConfirm(null)}>취소</Action></View>
              </View>}
              <View style={styles.panel}>
                <Label large>보관한 리포트</Label>
                {!data.reports.length && <Label soft>구매한 리포트가 여기에 쌓여요.</Label>}
                {[...data.reports].reverse().map(report => <View key={report.id} style={styles.historyRow}><View style={{ flex: 1 }}><Label>{GAME_INFO[report.game].title}</Label><Label soft>{date(report.purchasedAt)} / 완료 기록 {report.tasks.length}개</Label></View><Action secondary label={`${GAME_INFO[report.game].title} 보관 리포트 다시 보기`} onPress={() => setSelected(report)}>다시 보기</Action></View>)}
              </View>
            </>}
          </>}
        </View>
      </ScrollView>
    </SafeAreaView>
  </View>;
}
const styles = StyleSheet.create({
  panel: { backgroundColor: '#F0FCFFF5', borderColor: '#FFFFFF', borderWidth: 3, borderRadius: 28, padding: 22, gap: 18 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  text: { fontFamily: FONT, fontSize: 17, lineHeight: 25, color: '#174769', flexShrink: 1 },
  title: { fontSize: 26, lineHeight: 34, color: '#113B72' },
  button: { backgroundColor: '#087FA8', borderRadius: 20, minHeight: 48, paddingHorizontal: 20, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: FONT, color: '#FFFFFF', fontSize: 17, textAlign: 'center' },
  input: { borderWidth: 2, borderColor: '#75C8DB', borderRadius: 16, padding: 14, fontFamily: FONT, color: '#153D6A', backgroundColor: '#FFFFFF', fontSize: 24, textAlign: 'center' },
  stat: { flexGrow: 1, minWidth: 120, backgroundColor: '#DFF5F6', borderRadius: 18, padding: 16, gap: 5 },
  statValue: { fontFamily: FONT, fontSize: 32, color: '#126E85' },
  track: { height: 12, backgroundColor: '#D4E8F0', borderRadius: 8, overflow: 'hidden' },
  historyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#CEE6EE' },
});
