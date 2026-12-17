import type { History, Range } from '@mini-trader/shared';
import { Area, AreaChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { formatPrice } from '@/lib/format';

const rangeNames: Record<Range, string> = { '1D': '1 day', '1W': '1 week', '1M': '1 month', '1Y': '1 year' };

// Short ranges need the time of day, long ranges only the date.
const timeFormats: Record<Range, Intl.DateTimeFormatOptions> = {
  '1D': { hour: 'numeric', minute: '2-digit' },
  '1W': { weekday: 'short', hour: 'numeric', minute: '2-digit' },
  '1M': { month: 'short', day: 'numeric', year: 'numeric' },
  '1Y': { month: 'short', day: 'numeric', year: 'numeric' },
};

export function PriceChart({ history }: { history: History }) {
  const { symbol, range, points } = history;
  const first = points[0]?.price ?? 0;
  const last = points.at(-1)?.price ?? 0;
  // Green if the price ended higher than it started over this range, red if lower.
  const config: ChartConfig = {
    price: { label: 'Price', color: last >= first ? 'var(--gain)' : 'var(--loss)' },
  };

  return (
    <ChartContainer
      config={config}
      className="aspect-auto h-64 w-full"
      role="img"
      aria-label={`${symbol}, ${rangeNames[range]}: from ${formatPrice(first)} to ${formatPrice(last)}`}
    >
      <AreaChart data={points} accessibilityLayer={false} margin={{ top: 8, bottom: 8, left: 0, right: 0 }}>
        <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} hide />
        <YAxis domain={['dataMin', 'dataMax']} hide />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => formatTime(payload[0]?.payload.t, range)}
              formatter={(value) => formatPrice(Number(value))}
            />
          }
        />
        <Area
          dataKey="price"
          type="monotone"
          stroke="var(--color-price)"
          fill="var(--color-price)"
          fillOpacity={0.1}
          strokeWidth={2}
          isAnimationActive={false} // live ticks would restart the animation every 2 seconds
        />
      </AreaChart>
    </ChartContainer>
  );
}

function formatTime(t: number, range: Range): string {
  return new Date(t).toLocaleString('en-US', timeFormats[range]);
}
