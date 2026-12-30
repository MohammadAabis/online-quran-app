import { useCallback, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { api } from './api';

/**
 * Join the student's live class. The meeting URL is only handed out by /student/join, which
 * checks the join window and records attendance, so every join button goes through here.
 */
export function useJoinClass({ onJoined } = {}) {
  const toast = useToast();
  const [joining, setJoining] = useState(false);

  const join = useCallback(async () => {
    // Open the tab synchronously (inside the click) so popup blockers allow it.
    const win = window.open('about:blank', '_blank');
    setJoining(true);
    try {
      const res = await api.post('/student/join');
      if (win) {
        win.opener = null;
        win.location.href = res.url;
      } else {
        window.location.assign(res.url);
      }
      toast.success(
        res.attendance.status === 'late'
          ? 'Attendance recorded (late). May Allah bless your learning!'
          : 'Attendance recorded. Enjoy your class!',
      );
      onJoined?.(res);
    } catch (err) {
      win?.close();
      toast.error(err.message);
    } finally {
      setJoining(false);
    }
  }, [toast, onJoined]);

  return { join, joining };
}
