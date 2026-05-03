import { useEffect, useRef, useCallback } from 'react';

const REMINDER_HOUR = 21;
const REMINDER_MINUTE = 30;

function getNextReminderTime(): Date {
  const now = new Date();
  const reminder = new Date(now.getFullYear(), now.getMonth(), now.getDate(), REMINDER_HOUR, REMINDER_MINUTE, 0);
  if (reminder <= now) {
    reminder.setDate(reminder.getDate() + 1);
  }
  return reminder;
}

function msUntilNextReminder(): number {
  return getNextReminderTime().getTime() - Date.now();
}

export function useDailyNotification(onReminder: () => void, enabled: boolean) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onReminderRef = useRef(onReminder);
  onReminderRef.current = onReminder;

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio('/reminder-sound.mp3');
    audioRef.current.load();
  }, []);

  const playAlarm = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        // Browser may block autoplay, user interaction needed
      });
    }
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }, []);

  const showNotification = useCallback(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      new Notification('Daily Savings Reminder', {
        body: 'Time to take out ₹500 from your cash drawer and hand it to your mom for safekeeping!',
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        requireInteraction: true,
      });
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

    const scheduleNext = () => {
      const delay = msUntilNextReminder();
      timeoutRef.current = setTimeout(() => {
        showNotification();
        playAlarm();
        onReminderRef.current();
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [enabled, showNotification, playAlarm]);

  return { requestNotificationPermission, showNotification, playAlarm };
}
