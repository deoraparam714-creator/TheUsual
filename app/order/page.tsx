import { OrderMenu } from '@/components/order/OrderMenu';
import { SsupIntro } from '@/components/order/SsupIntro';

type SP = Promise<{ item?: string | string[]; location?: string | string[] }>;

export default async function OrderPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);
  const item = one(sp.item);
  return (
    <>
      <SsupIntro skip={!!item} />
      <OrderMenu initialItem={item} initialLocation={one(sp.location)} />
    </>
  );
}
