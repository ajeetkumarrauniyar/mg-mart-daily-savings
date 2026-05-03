import { useState, useEffect, useCallback } from 'react';
import { useSavings } from './hooks/useSavings';
import { useDailyNotification } from './hooks/useNotifications';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  Bell, 
  BellOff, 
  CheckCircle2, 
  XCircle, 
  PiggyBank, 
  CalendarDays, 
  TrendingUp, 
  AlertTriangle,
  IndianRupee,
  Clock,
  Volume2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  RotateCcw
} from 'lucide-react';
import './App.css';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function App() {
  const savings = useSavings();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission | 'unsupported'>('default');
  const [showMissedDays, setShowMissedDays] = useState(false);

  useEffect(() => {
    if ('Notification' in window) {
      setPermissionStatus(Notification.permission);
    } else {
      setPermissionStatus('unsupported');
    }
  }, []);

  const handleReminder = useCallback(() => {
    savings.setReminded();
  }, [savings]);

  const { requestNotificationPermission, showNotification, playAlarm } = useDailyNotification(handleReminder, notificationsEnabled);

  const toggleNotifications = async () => {
    if (permissionStatus === 'unsupported') return;
    
    if (!notificationsEnabled) {
      const granted = await requestNotificationPermission();
      if (granted) {
        setNotificationsEnabled(true);
        setPermissionStatus('granted');
      } else {
        setPermissionStatus(Notification.permission);
      }
    } else {
      setNotificationsEnabled(false);
    }
  };

  const streakCount = savings.streak();
  const progressPercent = savings.totalExpected > 0 
    ? Math.min(100, (savings.totalSaved / savings.totalExpected) * 100) 
    : 0;

  const missedList = savings.missedDays();
  const uncaughtMissed = missedList.filter(m => !m.isCaughtUp);
  const caughtUpCount = missedList.filter(m => m.isCaughtUp).length;

  const today = new Date();
  const isAfterReminderTime = today.getHours() > 21 || (today.getHours() === 21 && today.getMinutes() >= 30);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-green-950 to-teal-950 text-white">
      <div className="max-w-md mx-auto px-4 py-8 pb-24">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/20 mb-4">
            <PiggyBank className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Daily Savings</h1>
          <p className="text-emerald-300/70 text-sm mt-1">
            Started {formatDate(savings.startDate)}
          </p>
        </div>

        {/* Main Status Card */}
        <Card className="bg-emerald-900/40 border-emerald-700/30 backdrop-blur-sm mb-4">
          <CardContent className="p-6 text-center">
            <div className="mb-4">
              <span className="text-emerald-300/70 text-sm font-medium uppercase tracking-wider">Today's Status</span>
            </div>
            
            {savings.todaySaved ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                </div>
                <div>
                  <p className="text-xl font-semibold text-emerald-300">Saved Today!</p>
                  <p className="text-emerald-400/60 text-sm">₹500 is safe with mom</p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={savings.markNotSaved}
                  className="border-emerald-700/50 text-emerald-300 hover:bg-emerald-800/50 mt-2"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Undo
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <IndianRupee className="w-10 h-10 text-amber-400" />
                </div>
                <div>
                  <p className="text-xl font-semibold text-amber-300">Pending</p>
                  <p className="text-amber-400/60 text-sm">
                    {isAfterReminderTime 
                      ? "9:30 PM passed — save now!" 
                      : "Take out ₹500 at 9:30 PM"}
                  </p>
                </div>
                <Button 
                  onClick={savings.markSaved}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-6 text-lg rounded-xl shadow-lg shadow-emerald-900/50 transition-all hover:scale-105 active:scale-95"
                >
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  I Saved Today
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Card className="bg-emerald-900/30 border-emerald-700/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <CalendarDays className="w-4 h-4 text-emerald-400" />
                <span className="text-xs text-emerald-300/60 uppercase tracking-wider">Days Active</span>
              </div>
              <p className="text-2xl font-bold">{savings.totalDaysSinceStart}</p>
              <p className="text-xs text-emerald-400/50 mt-1">since Nov 19, 2025</p>
            </CardContent>
          </Card>

          <Card className="bg-emerald-900/30 border-emerald-700/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span className="text-xs text-emerald-300/60 uppercase tracking-wider">Streak</span>
              </div>
              <p className="text-2xl font-bold">{streakCount}</p>
              <p className="text-xs text-emerald-400/50 mt-1">days in a row</p>
            </CardContent>
          </Card>
        </div>

        {/* Money Stats */}
        <Card className="bg-emerald-900/30 border-emerald-700/20 mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-emerald-300/60 uppercase tracking-wider">Total Savings Progress</span>
              <span className="text-sm font-semibold text-emerald-300">{Math.round(progressPercent)}%</span>
            </div>
            <Progress 
              value={progressPercent} 
              className="h-3 bg-emerald-950/50 [&>div]:bg-emerald-500"
            />
            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-emerald-700/20">
              <div>
                <p className="text-xs text-emerald-300/60 mb-1">Saved</p>
                <p className="text-lg font-bold text-emerald-300">{formatCurrency(savings.totalSaved)}</p>
              </div>
              <div>
                <p className="text-xs text-emerald-300/60 mb-1">Target</p>
                <p className="text-lg font-bold text-white">{formatCurrency(savings.totalExpected)}</p>
              </div>
            </div>
            {savings.totalMissed > 0 && (
              <div className="mt-3 pt-3 border-t border-emerald-700/20 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span className="text-sm text-amber-300/80">
                  Missed: {formatCurrency(savings.totalMissed)}
                </span>
              </div>
            )}
            {caughtUpCount > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-blue-300/80">
                  {caughtUpCount} day{caughtUpCount > 1 ? 's' : ''} caught up
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Missed Days Catch-Up */}
        {uncaughtMissed.length > 0 && (
          <Card className="bg-amber-950/30 border-amber-700/20 mb-4">
            <CardContent className="p-4">
              <button 
                onClick={() => setShowMissedDays(!showMissedDays)}
                className="w-full flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <RotateCcw className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-sm text-amber-200">Catch Up Missed Days</p>
                    <p className="text-xs text-amber-400/60">{uncaughtMissed.length} day{uncaughtMissed.length > 1 ? 's' : ''} missed</p>
                  </div>
                </div>
                {showMissedDays ? <ChevronUp className="w-5 h-5 text-amber-400" /> : <ChevronDown className="w-5 h-5 text-amber-400" />}
              </button>
              
              {showMissedDays && (
                <div className="mt-4 space-y-2 max-h-64 overflow-y-auto pr-1">
                  {uncaughtMissed.map((missed) => (
                    <div 
                      key={missed.date}
                      className="flex items-center justify-between bg-amber-900/20 rounded-lg p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{missed.label}</p>
                        <p className="text-xs text-amber-400/50">₹500 missed</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => savings.catchUpMissedDay(missed.date)}
                        className="bg-amber-600 hover:bg-amber-500 text-white text-xs"
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Catch Up
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Caught Up Days (if any) */}
        {caughtUpCount > 0 && uncaughtMissed.length === 0 && (
          <Card className="bg-blue-950/20 border-blue-700/20 mb-4">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="font-medium text-sm text-blue-200">All Missed Days Caught Up!</p>
                <p className="text-xs text-blue-400/60">{caughtUpCount} day{caughtUpCount > 1 ? 's' : ''} recovered — great job!</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notification & Sound Settings */}
        <Card className="bg-emerald-900/30 border-emerald-700/20 mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <p className="font-medium text-sm">Daily Reminder</p>
                  <p className="text-xs text-emerald-300/50">Every day at 9:30 PM</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {permissionStatus === 'unsupported' ? (
                  <span className="text-xs text-red-300/60">Not supported</span>
                ) : (
                  <>
                    <Switch 
                      id="notifications" 
                      checked={notificationsEnabled}
                      onCheckedChange={toggleNotifications}
                    />
                    <Label htmlFor="notifications" className="sr-only">Toggle notifications</Label>
                  </>
                )}
              </div>
            </div>
            
            {/* Sound Toggle */}
            <div className="flex items-center justify-between pt-3 border-t border-emerald-700/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <Volume2 className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <p className="font-medium text-sm">Sound Alarm</p>
                  <p className="text-xs text-emerald-300/50">Plays with notification</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={playAlarm}
                className="border-emerald-700/30 text-emerald-300 hover:bg-emerald-800/30 text-xs"
              >
                <Volume2 className="w-3 h-3 mr-1" />
                Test Sound
              </Button>
            </div>
            
            {notificationsEnabled && permissionStatus === 'granted' && (
              <div className="mt-3 flex items-center gap-2 text-xs text-emerald-400/70 bg-emerald-500/10 rounded-lg p-2">
                <Bell className="w-3 h-3" />
                <span>You'll get a notification + sound at 9:30 PM tonight</span>
              </div>
            )}
            
            {!notificationsEnabled && permissionStatus !== 'unsupported' && (
              <div className="mt-3 flex items-center gap-2 text-xs text-amber-300/60 bg-amber-500/10 rounded-lg p-2">
                <BellOff className="w-3 h-3" />
                <span>Enable to get reminded automatically with sound</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            onClick={() => {
              showNotification();
              playAlarm();
            }}
            className="border-emerald-700/30 text-emerald-300 hover:bg-emerald-800/30"
            disabled={permissionStatus !== 'granted'}
          >
            <Bell className="w-4 h-4 mr-2" />
            Test Now
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (confirm('Reset all savings data? This cannot be undone.')) {
                localStorage.removeItem('daily-savings-data');
                window.location.reload();
              }
            }}
            className="border-red-900/30 text-red-400 hover:bg-red-900/20"
          >
            Reset Data
          </Button>
        </div>

        {/* Footer Note */}
        <p className="text-center text-xs text-emerald-500/40 mt-8">
          Keep this app open in a browser tab for reminders to work reliably.
          <br />
          Your data is stored locally on this device.
        </p>
      </div>
    </div>
  );
}
