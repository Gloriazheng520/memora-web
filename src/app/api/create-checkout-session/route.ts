import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

export async function POST(req: NextRequest) {
  try {
    const { amount, currency, bookingId, description, connectedAccountId } = await req.json();

    if (!amount || !currency || !bookingId) {
      return NextResponse.json({ error: 'Missing amount/currency/bookingId' }, { status: 400 });
    }

    // 平台抽佣 20%
    const applicationFeeAmount = Math.round(amount * 0.20); // 金额单位: 美分

    const session = await stripe.checkout.sessions.create(
      {
        mode: 'payment',
        line_items: [
          {
            price_data: {
              currency,
              product_data: { name: description || `Memora booking ${bookingId}` },
              unit_amount: amount * 100, // 从美元到美分
            },
            quantity: 1,
          },
        ],
        payment_intent_data: connectedAccountId
          ? {
              application_fee_amount: applicationFeeAmount * 100, // 抽佣(美分)
              transfer_data: { destination: connectedAccountId }, // 分账给摄影师
            }
          : undefined,
        success_url: `${req.nextUrl.origin}/?success=1&booking=${bookingId}`,
        cancel_url: `${req.nextUrl.origin}/?canceled=1&booking=${bookingId}`,
        metadata: { bookingId },
      },
      // 注意：如果是 destination charge，需要在 headers 指定连接账号
      connectedAccountId ? { stripeAccount: connectedAccountId } : undefined
    );

    return NextResponse.json({ sessionId: session.id });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
