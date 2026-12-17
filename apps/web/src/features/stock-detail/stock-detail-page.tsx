import { useParams } from 'react-router';

// Placeholder: the live price and chart arrive in TASK-009.
export function StockDetailPage() {
  const { symbol } = useParams();
  return <h1 className="text-2xl font-semibold">{symbol}</h1>;
}
