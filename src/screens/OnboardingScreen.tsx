import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNav } from '../app/RootNavigator';
import { AppText } from '../components/AppText';
import { Icon, type IconName } from '../components/Icon';
import { JalaliDatePicker } from '../components/Pickers';
import { Screen } from '../components/Screen';
import { Button, Callout, Card, IconBadge, Pill, Row, Stepper } from '../components/ui';
import { TRIAL_DAYS } from '../config';
import { seedSubjects, type Field } from '../db/subjects';
import { useApp } from '../state/AppContext';
import { makeStyles, radius, spacing, useTheme } from '../theme';
import { formatDurationFa, toFaDigits } from '../utils/digits';
import { formatJalaliDate, toJalali } from '../utils/jalali';

// F01 — visual design from memory/ui/_9 and _10.

const INTRO: { icon: IconName; tag: string; title: string; text: string }[] = [
  {
    icon: 'lock',
    tag: '۷ روز همه‌ی امکانات رایگان',
    title: 'تمرکز عمیق، بدون حواس‌پرتی',
    text: 'در زمان مطالعه یا کار عمیق، اینستاگرام و تلگرام و بازی‌ها قفل می‌شوند. تماس و پیامک همیشه بازند.',
  },
  {
    icon: 'timer',
    tag: 'ثبت خودکار',
    title: 'ساعت تمرکزت خودش ثبت می‌شود',
    text: 'هر جلسه با موضوعش ذخیره می‌شود و می‌بینی امروز و این هفته چقدر زمان گذاشتی.',
  },
  {
    icon: 'calendar',
    tag: 'همه‌چیز روی گوشی خودت',
    title: 'برنامه‌ریزی و هدف روزانه',
    text: 'برای کنکور یا هر هدف دیگری، برنامه‌ی هفتگی و گزارش پیشرفت همیشه جلوی چشمت است. هیچ داده‌ای از گوشی بیرون نمی‌رود.',
  },
];

type UserMode = 'konkur' | 'general';

const MODE_CARDS: { id: UserMode; icon: IconName; title: string; hint: string }[] = [
  {
    id: 'konkur',
    icon: 'school',
    title: 'کنکوری هستم',
    hint: 'انتخاب رشته، درس‌های تخصصی، شمارش معکوس تا روز کنکور و آمار تست',
  },
  {
    id: 'general',
    icon: 'work',
    title: 'کنکوری نیستم (تمرکز عمومی)',
    hint: 'تمرکز برای درس، دانشگاه، کار عمیق، کتاب خواندن یا دوری از گوشی',
  },
];

const FIELD_CARDS: { id: Field; letter: string; title: string; hint: string }[] = [
  { id: 'tajrobi', letter: 'ت', title: 'علوم تجربی', hint: 'زیست‌شناسی، شیمی، فیزیک' },
  { id: 'riazi', letter: 'ر', title: 'ریاضی و فیزیک', hint: 'ریاضیات، فیزیک، شیمی' },
  { id: 'ensani', letter: 'ا', title: 'علوم انسانی', hint: 'ادبیات، عربی، منطق' },
  { id: 'honar', letter: 'هـ', title: 'هنر', hint: 'درس‌هایت را خودت می‌سازی' },
  { id: 'zaban', letter: 'ز', title: 'زبان', hint: 'درس‌هایت را خودت می‌سازی' },
  { id: 'other', letter: 'س', title: 'سایر', hint: 'درس‌هایت را خودت می‌سازی' },
];

export function OnboardingScreen() {
  const nav = useNav();
  const { setSettingsBatch, reloadSubjects } = useApp();
  const { colors } = useTheme();
  const s = useStyles();
  const [step, setStep] = useState(0);
  const [userMode, setUserMode] = useState<UserMode | null>(null);
  const [field, setField] = useState<Field | null>(null);
  const [exam, setExam] = useState<number | null>(null);
  const [goal, setGoal] = useState(240);
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);

  const isGeneral = userMode === 'general';
  const totalSetupSteps = isGeneral ? 2 : 4;

  const finish = async () => {
    if (!userMode || busy) return;
    if (userMode === 'konkur' && !field) return;
    setBusy(true);
    try {
      if (userMode === 'konkur' && field) {
        await Promise.all([
          setSettingsBatch({
            user_mode: 'konkur',
            daily_goal_minutes: String(goal),
            field,
            exam_countdown_hidden: '0',
            exam_date: exam ? String(exam) : '',
          }),
          seedSubjects(field),
        ]);
        await reloadSubjects();
      } else {
        await setSettingsBatch({
          user_mode: 'general',
          daily_goal_minutes: String(goal),
          field: '',
          exam_date: '',
          exam_countdown_hidden: '1',
        });
      }
      nav.navigate('Permissions', { flow: 'onboarding' });
    } finally {
      setBusy(false);
    }
  };

  if (step === 0) {
    return (
      <Screen
        scroll={false}
        footer={
          <Button
            title="شروع راه‌اندازی"
            size="lg"
            onPress={() => setStep(1)}
          />
        }
      >
        <View style={s.intro}>
          <View style={s.heroIcon}>
            <Icon name="lock" size={52} color={colors.primary} />
          </View>
          <Pill label={`${toFaDigits(TRIAL_DAYS)} روز همه‌ی امکانات رایگان`} tone="primary" />
          <AppText variant="title" style={s.headline}>
            تمرکز عمیق، بدون حواس‌پرتی
          </AppText>
          <View style={{ gap: spacing.sm + 4, marginTop: spacing.xs }}>
            {INTRO.map(it => (
              <Row key={it.title} gap={spacing.md} style={{ alignItems: 'center' }}>
                <IconBadge name={it.icon} size={40} tone="primary" />
                <View style={{ flex: 1 }}>
                  <AppText weight="bold">{it.title}</AppText>
                  <AppText variant="caption" muted>{it.text}</AppText>
                </View>
              </Row>
            ))}
          </View>
        </View>
      </Screen>
    );
  }

  const setup = step - 1; // 0 mode; konkur: 1 field, 2 exam, 3 goal; general: 1 goal
  const header = (
    <Row style={{ justifyContent: 'space-between' }}>
      <Pill label={`گام ${toFaDigits(setup + 1)} از ${toFaDigits(totalSetupSteps)}`} tone="primary" dot={colors.primary} />
      {setup > 0 && (
        <Pressable onPress={() => setStep(step - 1)} hitSlop={12} accessibilityLabel="قبلی">
          <Icon name="back" color={colors.textMuted} />
        </Pressable>
      )}
    </Row>
  );

  if (setup === 0) {
    return (
      <Screen
        key="setup-mode"
        scroll={false}
        footer={
          <Button
            title="بعدی"
            size="lg"
            style={!userMode ? { opacity: 0.45 } : undefined}
            onPress={() => {
              if (!userMode) return;
              setStep(prev => prev + 1);
            }}
          />
        }
      >
        {header}
        <AppText variant="title" style={s.headline}>
          برای چه هدفی از تمرکز استفاده می‌کنی؟
        </AppText>
        <AppText muted>مسیرت بر اساس انتخابت تنظیم می‌شود؛ بعداً در تنظیمات قابل تغییر است.</AppText>
        <View style={{ gap: spacing.sm + 4 }}>
          {MODE_CARDS.map(m => {
            const on = userMode === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => {
                  setUserMode(m.id);
                  setGoal(m.id === 'general' ? 120 : 240);
                }}
                accessibilityState={{ selected: on }}
                style={[s.modeCard, on && s.fieldCardOn]}
              >
                <Row gap={spacing.md} style={{ alignItems: 'center' }}>
                  <IconBadge name={m.icon} size={44} tone={m.id === 'konkur' ? 'primary' : 'cyan'} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <AppText weight="bold" variant="subtitle">
                      {m.title}
                    </AppText>
                    <AppText variant="caption" muted>
                      {m.hint}
                    </AppText>
                  </View>
                  <View style={[s.radio, on && { borderColor: colors.primaryDeep }]}>
                    {on && <Icon name="check" size={14} color={colors.primaryDeep} />}
                  </View>
                </Row>
              </Pressable>
            );
          })}
        </View>
      </Screen>
    );
  }

  if (!isGeneral && setup === 1) {
    return (
      <Screen footer={<Button title="بعدی" size="lg" disabled={!field} onPress={() => setStep(step + 1)} />}>
        {header}
        <AppText variant="title" style={s.headline}>
          رشته‌ی تحصیلی‌ات را انتخاب کن
        </AppText>
        <AppText muted>فهرست درس‌ها از رشته ساخته می‌شود؛ بعداً در تنظیمات قابل تغییر است.</AppText>
        <View style={s.fieldGrid}>
          {FIELD_CARDS.map(f => {
            const on = field === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setField(f.id)}
                accessibilityState={{ selected: on }}
                style={[s.fieldCard, on && s.fieldCardOn]}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={[s.letter, on && { backgroundColor: colors.primaryDeep }]}>
                    <AppText weight="bold" color={on ? '#FFFFFF' : colors.primary}>
                      {f.letter}
                    </AppText>
                  </View>
                  <View style={[s.radio, on && { borderColor: colors.primaryDeep }]}>
                    {on && <Icon name="check" size={14} color={colors.primaryDeep} />}
                  </View>
                </Row>
                <AppText weight="bold" variant="subtitle">
                  {f.title}
                </AppText>
                <AppText variant="caption" muted>
                  {f.hint}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Screen>
    );
  }

  if (!isGeneral && setup === 2) {
    return (
      <Screen
        footer={
          <>
            <Button title="بعدی" size="lg" disabled={!exam} onPress={() => setStep(step + 1)} />
            <Button title="بعداً" variant="ghost" onPress={() => setStep(step + 1)} />
          </>
        }
      >
        {header}
        <AppText variant="title" style={s.headline}>
          تاریخ کنکورت کی است؟
        </AppText>
        <AppText muted>تاریخ دقیق هر سال اعلام می‌شود؛ هر وقت خواستی در تنظیمات عوضش کن.</AppText>
        <Card onPress={() => setPicker(true)}>
          <Row gap={spacing.md}>
            <IconBadge name="calendar" size={44} />
            <View style={{ flex: 1 }}>
              <AppText variant="caption" muted>
                تاریخ کنکور
              </AppText>
              <AppText weight="bold" variant="subtitle">
                {exam ? formatJalaliDate(exam) : 'انتخاب تاریخ'}
              </AppText>
            </View>
            <Icon name="forward" color={colors.textMuted} />
          </Row>
        </Card>
        <JalaliDatePicker
          visible={picker}
          value={exam}
          onClose={() => setPicker(false)}
          onPick={setExam}
          title="تاریخ کنکور"
          minYear={toJalali(Date.now()).jy}
        />
      </Screen>
    );
  }

  return (
    <Screen key="setup-goal" footer={<Button title="ادامه و تنظیم دسترسی‌ها" size="lg" loading={busy} onPress={finish} />}>
      {header}
      <AppText variant="title" style={s.headline}>
        {isGeneral ? 'روزانه چند ساعت تمرکز می‌خواهی؟' : 'روزانه چند ساعت مطالعه می‌خواهی؟'}
      </AppText>
      <AppText muted>هدف منطقی بگذار؛ پیوستگی از شدت مهم‌تر است.</AppText>
      <Card>
        <AppText variant="caption" muted center>
          هدف هر روز
        </AppText>
        <AppText style={s.goal} center color={colors.text}>
          {formatDurationFa(goal)}
        </AppText>
        <Stepper
          value={toFaDigits(goal / 60)}
          label="ساعت"
          onPlus={() => setGoal(g => Math.min(14 * 60, g + 30))}
          onMinus={() => setGoal(g => Math.max(60, g - 30))}
        />
      </Card>
      <Callout text="هر روز که به هدفت برسی، به زنجیره‌ی روزهای پیاپی اضافه می‌شود. بعداً در تنظیمات قابل تغییر است." icon="flame" tone="warning" />
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  intro: { flex: 1, justifyContent: 'center', gap: spacing.md },
  heroIcon: {
    alignSelf: 'center',
    width: 140,
    height: 140,
    borderRadius: 44,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  headline: { fontSize: 26, lineHeight: 40 },
  dash: { width: 8, height: 6, borderRadius: 3, backgroundColor: c.border },
  dashActive: { width: 28 },
  fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 4 },
  fieldCard: {
    flexBasis: '46%',
    flexGrow: 1,
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: c.border,
    padding: spacing.md,
    gap: 6,
    elevation: 1,
  },
  modeCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: c.border,
    padding: spacing.md,
    elevation: 1,
  },
  fieldCardOn: { borderColor: c.primaryDeep, backgroundColor: c.surfaceAlt },
  letter: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goal: { fontFamily: 'Vazirmatn-Bold', fontSize: 34, lineHeight: 50 },
}));
