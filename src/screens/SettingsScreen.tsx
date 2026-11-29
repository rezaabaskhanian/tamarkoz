import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { Linking, PermissionsAndroid } from 'react-native';
import { usePaywall } from '../app/hooks';
import { useNav } from '../app/RootNavigator';
import { AppText } from '../components/AppText';
import { JalaliDatePicker, NumberInput, TimeStepper } from '../components/Pickers';
import { Screen } from '../components/Screen';
import { MotivationSheet } from '../components/Motivation';
import { Sheet } from '../components/Sheet';
import {
  Button,
  Card,
  Chip,
  Divider,
  ListItem,
  PremiumBadge,
  Row,
  SectionTitle,
  Segmented,
  ToggleItem,
} from '../components/ui';
import { FREE_BLOCKED_APPS_LIMIT, SUPPORT_EMAIL, SUPPORT_TELEGRAM } from '../config';
import { FIELDS, type Field } from '../db/subjects';
import { focus } from '../native/focus';
import { clearAllData } from '../services/backup';
import { daysLeft } from '../services/entitlement';
import { hasRequiredPermissions, useApp } from '../state/AppContext';
import type { ThemePref } from '../theme';
import { formatDurationFa, toFaDigits } from '../utils/digits';
import { formatJalaliDate, formatMinuteOfDay, toJalali } from '../utils/jalali';
import { showAlert } from '../components/Dialog';

const GOALS = [0, 120, 240, 360, 480, 600];

export function SettingsScreen() {
  const nav = useNav();
  const paywall = usePaywall();
  const app = useApp();
  const { settings, setSetting, active, isPremium, access, permissions, blockedApps, subjects } = app;
  const strictNow = active?.mode === 'strict';

  const [examPicker, setExamPicker] = useState(false);
  const [modeSheet, setModeSheet] = useState(false);
  const [fieldSheet, setFieldSheet] = useState(false);
  const isGeneral = settings.user_mode === 'general';
  const [goalSheet, setGoalSheet] = useState(false);
  const [reminderSheet, setReminderSheet] = useState(false);
  const [motivationSheet, setMotivationSheet] = useState(false);
  const [goal, setGoal] = useState<number | null>(Number(settings.daily_goal_minutes) || 0);
  const [reminderTime, setReminderTime] = useState(Number(settings.daily_reminder_time) || 1020);
  const [admin, setAdmin] = useState(false);
  const [version, setVersion] = useState('');

  useEffect(() => {
    // The version comes from android/gradle.properties via BuildConfig.
    focus.deviceInfo().then(d => setVersion(d.appVersion)).catch(() => {});
  }, []);

  useFocusEffect(
    useCallback(() => {
      focus.isDeviceAdminActive().then(setAdmin).catch(() => {});
    }, []),
  );

  const toggle = (key: Parameters<typeof setSetting>[0]) => (v: boolean) => setSetting(key, v ? '1' : '0');
  const exam = Number(settings.exam_date) || 0;
  const fieldLabel = FIELDS.find(f => f.id === settings.field)?.label ?? 'انتخاب نشده';

  const clearData = () => {
    if (active) {
      showAlert('جلسه در حال اجراست', 'وسط جلسه نمی‌شود داده‌ها را پاک کرد.');
      return;
    }
    showAlert('پاک کردن همه‌ی داده‌ها؟', 'همه‌ی جلسه‌ها، درس‌ها، برنامه و تنظیمات پاک می‌شود.', [
      { text: 'نه', style: 'cancel' },
      {
        text: 'ادامه',
        style: 'destructive',
        onPress: () =>
          showAlert('مطمئنی؟', 'این کار برگشت ندارد. خرید از بازار با «بازیابی خرید» برمی‌گردد.', [
            { text: 'نه، منصرف شدم', style: 'cancel' },
            {
              text: 'بله، همه را پاک کن',
              style: 'destructive',
              onPress: async () => {
                if (!(await focus.clearNativeData())) return;
                await clearAllData();
                await app.reloadAll();
                nav.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
              },
            },
          ]),
      },
    ]);
  };

  return (
    <Screen title="تنظیمات">
      <Card>
        <ListItem
          title={
            access.source === 'purchase'
              ? 'اشتراک فعال است'
              : access.source === 'trial'
                ? `دوره‌ی رایگان · ${toFaDigits(daysLeft(access.until))} روز مانده`
                : 'نسخه‌ی رایگان'
          }
          subtitle={
            isPremium ? `تا ${formatJalaliDate(access.until)}` : 'خرید اشتراک ۱ یا ۶ ماهه و بازیابی خرید'
          }
          icon="star"
          iconTone="warning"
          onPress={() => (isPremium ? nav.navigate('Purchase', { reason: 'settings' }) : paywall('settings'))}
        />
      </Card>

      {!isGeneral && (
        <>
          <SectionTitle>کنکور</SectionTitle>
          <Card>
            <ListItem title="تاریخ کنکور"
              icon="calendar"
              iconTone="cyan" subtitle={exam ? formatJalaliDate(exam) : 'تعیین نشده'} onPress={() => setExamPicker(true)} />
            <Divider />
            <ListItem title="رشته"
              icon="book"
              iconTone="orange" subtitle={fieldLabel} onPress={() => setFieldSheet(true)} />
            {settings.exam_countdown_hidden === '1' && (
              <>
                <Divider />
                <ListItem title="نمایش دوباره‌ی شمارش معکوس"
                  icon="calendar"
                  iconTone="cyan" onPress={() => setSetting('exam_countdown_hidden', '0')} />
              </>
            )}
          </Card>
        </>
      )}

      <SectionTitle>{isGeneral ? 'تمرکز و مطالعه' : 'مطالعه'}</SectionTitle>
      <Card>
        <ListItem
          title="مسیر استفاده"
          icon={isGeneral ? 'work' : 'school'}
          iconTone="primary"
          subtitle={isGeneral ? 'عمومی (غیرکنکوری)' : 'کنکوری'}
          onPress={() => setModeSheet(true)}
        />
        <Divider />
        <ListItem title="درس‌ها"
          icon="book"
          iconTone="orange" subtitle={`${toFaDigits(subjects.length)} درس`} onPress={() => nav.navigate('Subjects')} />
        <Divider />
        <ListItem
          title="اپ‌های ممنوع"
          icon="block"
          iconTone="pink"
          subtitle={`${toFaDigits(blockedApps.length)} اپ${!isPremium ? ` · رایگان تا ${toFaDigits(FREE_BLOCKED_APPS_LIMIT)} اپ` : ''}`}
          onPress={() => nav.navigate('BlockedApps', { flow: 'settings' })}
        />
        <Divider />
        <ListItem
          title="هدف روزانه"
          icon="target"
          iconTone="strict"
          subtitle={Number(settings.daily_goal_minutes) ? formatDurationFa(Number(settings.daily_goal_minutes)) : 'بدون هدف'}
          onPress={() => setGoalSheet(true)}
        />
        <Divider />
        <ListItem
          title="چرا درس می‌خوانم؟"
          icon="sparkle"
          iconTone="pink"
          subtitle={settings.motivation.trim() || 'روی صفحه‌ی قفل نشان داده می‌شود'}
          onPress={() => setMotivationSheet(true)}
        />
        <Divider />
        <ListItem title="ثبت دستی ساعت مطالعه"
          icon="add"
          iconTone="cyan" onPress={() => nav.navigate('ManualLog')} />
      </Card>

      <SectionTitle>قفل</SectionTitle>
      <Card>
        <ListItem
          title="وضعیت مجوزها"
          icon="shield"
          iconTone="primary"
          subtitle={hasRequiredPermissions(permissions) ? 'مجوزهای اجباری فعال‌اند' : 'یک مجوز اجباری خاموش است'}
          danger={!hasRequiredPermissions(permissions)}
          onPress={() => nav.navigate('Permissions', { flow: 'status' })}
        />
        <Divider />
        <ToggleItem
          title="قفل تنظیمات گوشی در حالت سخت"
          icon="lock"
          iconTone="strict"
          subtitle={strictNow ? 'در جلسه‌ی سخت قابل تغییر نیست' : 'برنامه‌ی تنظیمات و صفحه‌ی حذف برنامه‌ها هم قفل می‌شوند'}
          value={settings.block_system_settings_in_strict === '1'}
          onChange={toggle('block_system_settings_in_strict')}
          disabled={strictNow}
        />
        <Divider />
        <ListItem
          title="محافظت در برابر حذف اپ"
          icon="delete"
          iconTone="pink"
          subtitle={admin ? 'فعال است' : 'حذف اپ وسط جلسه‌ی سخت را سخت‌تر می‌کند'}
          right={!isPremium && !admin ? <PremiumBadge /> : undefined}
          disabled={admin && strictNow}
          onPress={() => {
            if (!isPremium && !admin) return paywall('settings');
            if (admin) {
              showAlert('غیرفعال کردن محافظت؟', '', [
                { text: 'نه', style: 'cancel' },
                {
                  text: 'غیرفعال کن',
                  style: 'destructive',
                  onPress: () => {
                    focus.removeDeviceAdmin();
                    setTimeout(() => focus.isDeviceAdminActive().then(setAdmin), 500);
                  },
                },
              ]);
            } else {
              showAlert(
                'محافظت در برابر حذف',
                'با فعال کردن «مدیر دستگاه»، تا وقتی این دسترسی روشن است اندروید اجازه‌ی حذف اپ را نمی‌دهد. در حالت سخت تنظیمات گوشی قفل است، پس وسط جلسه نمی‌شود خاموشش کرد. بیرون از جلسه هر وقت خواستی از همین‌جا خاموشش کن.',
                [
                  { text: 'بعداً', style: 'cancel' },
                  { text: 'فعال کن', onPress: () => focus.requestDeviceAdmin() },
                ],
              );
            }
          }}
        />
        <Divider />
        <ListItem title="قفل کار نمی‌کند؟"
          icon="warning"
          iconTone="orange" subtitle="راهنمای شیائومی، سامسونگ و هواوی" onPress={() => nav.navigate('Troubleshoot')} />
        <Divider />
        <ListItem title="محدودیت‌های قفل"
          icon="layers"
          iconTone="cyan" onPress={() => nav.navigate('Info', { page: 'limits' })} />
      </Card>

      <SectionTitle>اعلان‌ها</SectionTitle>
      <Card>
        <ToggleItem title="صدای پایان جلسه"
          icon="bell"
          iconTone="orange" value={settings.finish_sound === '1'} onChange={toggle('finish_sound')} />
        <Divider />
        <ToggleItem
          title="یادآور نوبت برنامه"
          icon="calendar"
          iconTone="cyan"
          subtitle="پنج دقیقه قبل از شروع"
          value={settings.notif_schedule_reminder === '1'}
          onChange={toggle('notif_schedule_reminder')}
        />
        <Divider />
        <ToggleItem
          title="یادآور «امروز وقت تمرین است»"
          icon="clock"
          iconTone="strict"
          subtitle={
            settings.daily_reminder_enabled === '1'
              ? `هر روز ساعت ${formatMinuteOfDay(Number(settings.daily_reminder_time))} · برای تغییر ساعت بزن`
              : 'خاموش'
          }
          value={settings.daily_reminder_enabled === '1'}
          onChange={v => (v ? setReminderSheet(true) : setSetting('daily_reminder_enabled', '0'))}
        />
        {settings.daily_reminder_enabled === '1' && (
          <Button title="تغییر ساعت یادآور" variant="ghost" size="sm" onPress={() => setReminderSheet(true)} />
        )}
        <Divider />
        <ToggleItem
          title="یادآور پایان اعتبار"
          icon="star"
          iconTone="warning"
          subtitle="یک روز قبل از پایان دوره‌ی رایگان، سه روز قبل از پایان اشتراک"
          value={settings.notif_expiry === '1'}
          onChange={toggle('notif_expiry')}
        />
      </Card>

      <SectionTitle>پوسته</SectionTitle>
      <Card>
        <Segmented<ThemePref>
          value={settings.theme as ThemePref}
          onChange={v => setSetting('theme', v)}
          options={[
            { value: 'light', label: 'روشن', icon: 'sparkle' },
            { value: 'dark', label: 'تیره', icon: 'clock' },
            { value: 'system', label: 'خودکار', icon: 'settings' },
          ]}
        />
        <AppText variant="caption" muted>
          ویجت صفحه‌ی اصلی (نسخه‌ی کامل): صفحه‌ی اصلی گوشی را نگه دار، «ویجت‌ها» را بزن و «تمرکز» را اضافه کن.
        </AppText>
      </Card>

      <SectionTitle>داده‌ها</SectionTitle>
      <Card>
        <ListItem title="پشتیبان‌گیری و بازیابی با فایل"
          icon="layers"
          iconTone="cyan" onPress={() => nav.navigate('Backup')} />
        <Divider />
        <ListItem title="پاک کردن همه‌ی داده‌ها"
          icon="delete"
          iconTone="pink" danger disabled={Boolean(active)} onPress={clearData} />
      </Card>

      <SectionTitle>درباره</SectionTitle>
      <Card>
        <ListItem title="درباره‌ی تمرکز"
          icon="target"
          iconTone="strict" subtitle={version ? `نسخه‌ی ${toFaDigits(version)}` : undefined} onPress={() => nav.navigate('Info', { page: 'about' })} />
        <Divider />
        <ListItem title="حریم خصوصی"
          icon="lock"
          iconTone="strict" subtitle="هیچ داده‌ای از گوشی بیرون نمی‌رود" onPress={() => nav.navigate('Info', { page: 'privacy' })} />
        <Divider />
        <ListItem
          title="پشتیبانی در تلگرام"
          icon="share"
          iconTone="cyan"
          subtitle={`@${SUPPORT_TELEGRAM}`}
          onPress={() => Linking.openURL(`https://t.me/${SUPPORT_TELEGRAM}`).catch(() => {})}
        />
        <Divider />
        <ListItem
          title="پشتیبانی با ایمیل"
          icon="bell"
          iconTone="orange"
          subtitle={SUPPORT_EMAIL}
          onPress={() =>
            Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('پشتیبانی تمرکز')}`).catch(() =>
              showAlert('ایمیل پشتیبانی', SUPPORT_EMAIL),
            )
          }
        />
      </Card>

      <JalaliDatePicker
        visible={examPicker}
        value={exam || null}
        onClose={() => setExamPicker(false)}
        onPick={ms => {
          setSetting('exam_date', String(ms));
          setSetting('exam_countdown_hidden', '0');
        }}
        title="تاریخ کنکور"
        minYear={toJalali(Date.now()).jy}
      />

      <MotivationSheet visible={motivationSheet} onClose={() => setMotivationSheet(false)} />

      <Sheet visible={modeSheet} onClose={() => setModeSheet(false)} title="مسیر استفاده">
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip
            label="کنکوری"
            selected={!isGeneral}
            onPress={() => {
              setSetting('user_mode', 'konkur');
              setSetting('exam_countdown_hidden', '0');
              setModeSheet(false);
            }}
          />
          <Chip
            label="عمومی (غیرکنکوری)"
            selected={isGeneral}
            onPress={() => {
              setSetting('user_mode', 'general');
              setSetting('exam_countdown_hidden', '1');
              setModeSheet(false);
            }}
          />
        </Row>
        <AppText variant="caption" muted>
          در مسیر عمومی، بخش‌های کنکور (رشته، شمارش معکوس و آمار تست) پنهان می‌شوند.
        </AppText>
      </Sheet>

      <Sheet visible={fieldSheet} onClose={() => setFieldSheet(false)} title="رشته">
        <Row style={{ flexWrap: 'wrap' }}>
          {FIELDS.map(f => (
            <Chip
              key={f.id}
              label={f.label}
              selected={settings.field === f.id}
              onPress={() => {
                setSetting('field', f.id as Field);
                setFieldSheet(false);
              }}
            />
          ))}
        </Row>
        <AppText variant="caption" muted>
          درس‌های فعلی دست نمی‌خورند؛ از «درس‌ها» تغییرشان بده.
        </AppText>
      </Sheet>

      <Sheet visible={goalSheet} onClose={() => setGoalSheet(false)} title="هدف روزانه">
        <Row style={{ flexWrap: 'wrap' }}>
          {GOALS.map(g => (
            <Chip key={g} label={g ? formatDurationFa(g) : 'بدون هدف'} selected={goal === g} onPress={() => setGoal(g)} />
          ))}
        </Row>
        <NumberInput value={goal} onChange={setGoal} placeholder="دقیقه" maxLength={4} />
        <Button
          title="ذخیره"
          disabled={goal == null || goal > 1200}
          onPress={() => {
            setSetting('daily_goal_minutes', String(goal ?? 0));
            setGoalSheet(false);
          }}
        />
      </Sheet>

      <Sheet visible={reminderSheet} onClose={() => setReminderSheet(false)} title="ساعت یادآور روزانه">
        <AppText variant="caption" muted center>
          هر روز همین ساعت اعلان «امروز وقت تمرین است» می‌آید.
        </AppText>
        <TimeStepper value={reminderTime} onChange={setReminderTime} />
        <Button
          title="ذخیره"
          onPress={async () => {
            await setSetting('daily_reminder_time', String(reminderTime));
            await setSetting('daily_reminder_enabled', '1');
            setReminderSheet(false);
            // Android 13+: the reminder can't show without the notification permission.
            if (permissions?.notificationsRuntime && !permissions.notifications) {
              await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
              app.refreshPermissions().catch(() => {});
            }
          }}
        />
      </Sheet>
    </Screen>
  );
}
