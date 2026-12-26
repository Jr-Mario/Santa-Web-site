import { useEffect, useState } from 'react';

interface TimeLeft {
  label: string;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeHolidayCountdown(): TimeLeft {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();

  // Between Dec 25 and Dec 31: count down to end of Festive Season Sale
  if (month === 11 && date >= 25) {
    const saleEnd = new Date(year, 11, 31, 23, 59, 59).getTime();
    const diff = Math.max(0, saleEnd - now.getTime());
    return {
      label: date === 25 ? 'Merry Christmas · Festive Sale Ends In' : 'Holiday Season Sale Ends In',
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  }

  // Otherwise count down to Christmas Day
  const targetYear = month === 11 && date > 25 ? year + 1 : year;
  const xmas = new Date(targetYear, 11, 25, 0, 0, 0).getTime();
  const diff = Math.max(0, xmas - now.getTime());
  return {
    label: 'Countdown to Christmas Day',
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

export function HolidayCountdown() {
  const [time, setTime] = useState<TimeLeft>(() => computeHolidayCountdown());

  useEffect(() => {
    const timer = window.setInterval(() => setTime(computeHolidayCountdown()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="inline-flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-4 py-2.5 bg-[#10261D]/75 border border-[#E0B34E]/35 backdrop-blur-sm text-[#FFFDF8]">
      <span className="text-[11px] uppercase tracking-[0.14em] text-[#E0B34E] font-medium whitespace-nowrap">
        {time.label}
      </span>
      <div className="flex items-center gap-2 tabular-nums text-xs sm:text-sm font-medium">
        <span><strong className="font-semibold text-white">{pad(time.days)}</strong>d</span>
        <span className="text-[#E0B34E]/70">:</span>
        <span><strong className="font-semibold text-white">{pad(time.hours)}</strong>h</span>
        <span className="text-[#E0B34E]/70">:</span>
        <span><strong className="font-semibold text-white">{pad(time.minutes)}</strong>m</span>
        <span className="text-[#E0B34E]/70">:</span>
        <span><strong className="font-semibold text-white">{pad(time.seconds)}</strong>s</span>
      </div>
    </div>
  );
}
