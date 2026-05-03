import { useState, useEffect, useCallback } from 'react';

const START_DATE = new Date('2025-11-19');
const DAILY_AMOUNT = 500;
const STORAGE_KEY = 'daily-savings-data';

interface SavingsData {
  savedDates: string[];
  caughtUpDates: string[];
  lastRemindedDate: string | null;
}

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

function daysBetween(start: Date, end: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((end.getTime() - start.getTime()) / msPerDay) + 1;
}

function getAllDatesBetween(start: Date, end: Date): string[] {
  const dates: string[] = [];
  const current = new Date(start);
  const endTime = end.getTime();
  while (current.getTime() <= endTime) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

function loadData(): SavingsData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Migrate old data without caughtUpDates
      if (!parsed.caughtUpDates) parsed.caughtUpDates = [];
      return parsed;
    }
  } catch { /* ignore */ }
  return { savedDates: [], caughtUpDates: [], lastRemindedDate: null };
}

function saveData(data: SavingsData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function useSavings() {
  const [data, setData] = useState<SavingsData>(loadData);
  const today = getToday();

  useEffect(() => {
    saveData(data);
  }, [data]);

  const todaySaved = data.savedDates.includes(today);
  const totalDaysSinceStart = Math.max(0, daysBetween(START_DATE, new Date()));
  const totalExpected = totalDaysSinceStart * DAILY_AMOUNT;
  const totalSaved = data.savedDates.length * DAILY_AMOUNT;
  const totalMissed = totalExpected - totalSaved;

  const streak = useCallback((): number => {
    const dates = [...data.savedDates].sort();
    if (dates.length === 0) return 0;
    let streakCount = 0;
    const now = new Date();
    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(now);
      checkDate.setDate(checkDate.getDate() - i);
      const checkStr = checkDate.toISOString().split('T')[0];
      if (dates.includes(checkStr)) {
        streakCount++;
      } else if (i === 0 && !todaySaved) {
        continue;
      } else {
        break;
      }
    }
    return streakCount;
  }, [data.savedDates, todaySaved]);

  const missedDays = useCallback((): { date: string; label: string; isCaughtUp: boolean }[] => {
    const allDates = getAllDatesBetween(START_DATE, new Date());
    const missed = allDates
      .filter(d => !data.savedDates.includes(d) && d !== today)
      .map(d => {
        const date = new Date(d + 'T00:00:00');
        const isCaughtUp = data.caughtUpDates.includes(d);
        return {
          date: d,
          label: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          isCaughtUp,
        };
      })
      .reverse(); // Most recent first
    return missed;
  }, [data.savedDates, data.caughtUpDates, today]);

  const catchUpMissedDay = useCallback((date: string) => {
    setData(prev => {
      if (prev.savedDates.includes(date)) return prev;
      return {
        ...prev,
        savedDates: [...prev.savedDates, date],
        caughtUpDates: [...prev.caughtUpDates, date],
      };
    });
  }, []);

  const undoCatchUp = useCallback((date: string) => {
    setData(prev => ({
      ...prev,
      savedDates: prev.savedDates.filter(d => d !== date),
      caughtUpDates: prev.caughtUpDates.filter(d => d !== date),
    }));
  }, []);

  const markSaved = useCallback(() => {
    setData(prev => {
      if (prev.savedDates.includes(today)) return prev;
      return { ...prev, savedDates: [...prev.savedDates, today] };
    });
  }, [today]);

  const markNotSaved = useCallback(() => {
    setData(prev => ({
      ...prev,
      savedDates: prev.savedDates.filter(d => d !== today),
      caughtUpDates: prev.caughtUpDates.filter(d => d !== today),
    }));
  }, [today]);

  const setReminded = useCallback(() => {
    setData(prev => ({ ...prev, lastRemindedDate: today }));
  }, [today]);

  const alreadyRemindedToday = data.lastRemindedDate === today;

  return {
    todaySaved,
    totalDaysSinceStart,
    totalExpected,
    totalSaved,
    totalMissed,
    streak,
    missedDays,
    catchUpMissedDay,
    undoCatchUp,
    markSaved,
    markNotSaved,
    setReminded,
    alreadyRemindedToday,
    dailyAmount: DAILY_AMOUNT,
    savedDates: data.savedDates,
    caughtUpDates: data.caughtUpDates,
    startDate: START_DATE,
  };
}
