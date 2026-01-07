'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase/auth/use-user';
import { Check, Lock, CreditCard, Users, Shield } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

function CurrentPlanCard({
  planId,
  isLoading,
}: {
  planId: 'free' | 'pro' | undefined;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
      </Card>
    );
  }

  const isPro = planId === 'pro';
  const planName = isPro ? 'Pro' : 'Free';
  const price = isPro ? 9.9 : 0;
  // Mock data for renewal, as Stripe is not integrated yet.
  const renewalDate = new Date();
  renewalDate.setMonth(renewalDate.getMonth() + 1);

  return (
    <Card className="bg-secondary">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Your Current Plan: {planName}</CardTitle>
            <CardDescription>
              {isPro
                ? `Renews automatically on ${renewalDate.toLocaleDateString(
                    'en-GB'
                  )}`
                : 'No auto-renewal. Free forever.'}
            </CardDescription>
          </div>
          <div className="text-2xl font-bold sm:text-right">
            {formatPrice(price)}
            <span className="text-sm font-normal text-muted-foreground">
              /month
            </span>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}

function SubscriptionActions({ planId }: { planId: 'free' | 'pro' }) {
  const isPro = planId === 'pro';

  if (isPro) {
    return (
      <div className="space-y-4 text-center">
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Button size="lg" variant="outline" disabled>
            Manage billing
          </Button>
          <Button size="lg" variant="destructive" disabled>
            Cancel subscription
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Your access remains until the end of the billing period.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 text-center">
      <Button size="lg" className="w-full max-w-xs" disabled>
        Upgrade to Pro — {formatPrice(9.9)} / month
      </Button>
      <p className="text-sm text-muted-foreground">
        Cancel anytime. No hidden fees.
      </p>
    </div>
  );
}

export default function BillingPage() {
  const { userProfile, isUserLoading } = useUser();

  const planId = userProfile?.planId;

  return (
    <div className="max-w-4xl mx-auto pb-8 space-y-12">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Billing & Subscription
        </h1>
        <p className="text-muted-foreground">
          Manage your plan and billing details.
        </p>
      </div>

      <CurrentPlanCard planId={planId} isLoading={isUserLoading} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <Card>
          <CardHeader>
            <CardTitle>Free</CardTitle>
            <CardDescription>Perfect for getting started.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-4xl font-bold">
              {formatPrice(0)}
              <span className="text-lg font-normal text-muted-foreground">
                /month
              </span>
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                Up to 10 products
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                Search-based public page
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                No credit card required
              </li>
            </ul>
          </CardContent>
          <CardFooter>
            {planId === 'free' && (
              <Button variant="outline" className="w-full" disabled>
                Your Current Plan
              </Button>
            )}
          </CardFooter>
        </Card>

        <Card className="border-primary">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Pro</CardTitle>
              <Badge>Most Popular</Badge>
            </div>
            <CardDescription>
              For serious sellers who need more.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-4xl font-bold">
              {formatPrice(9.9)}
              <span className="text-lg font-normal text-muted-foreground">
                /month
              </span>
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                Up to 500 products
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                Search-based public page
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                Priority support (coming soon)
              </li>
            </ul>
          </CardContent>
          <CardFooter>
            {planId === 'pro' && (
              <Button variant="outline" className="w-full" disabled>
                Your Current Plan
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>

      {!isUserLoading && planId && <SubscriptionActions planId={planId} />}
      
      <Separator />

      <div className="space-y-4 rounded-lg border bg-secondary p-6">
        <h3 className="text-lg font-semibold">
          Downgrade & Cancellation Policy
        </h3>
        <p className="text-sm text-muted-foreground">
          We believe in fair, transparent billing. Here’s what happens if you
          cancel your Pro plan:
        </p>
        <ul className="space-y-2 text-sm">
          <li className="flex items-start gap-3">
            <Check className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
            <span>
              <span className="font-semibold text-foreground">
                You keep all your products.
              </span>{' '}
              No data is ever deleted when you downgrade.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Lock className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
            <span>
              <span className="font-semibold text-foreground">
                Only the first 10 products remain manageable.
              </span>{' '}
              Items #11 and beyond will be locked until you upgrade again.
            </span>
          </li>
        </ul>
      </div>

      <div className="text-center space-y-4 text-sm text-muted-foreground">
        <p>Secure payments powered by Stripe</p>
        <div className="flex justify-center items-center gap-4">
            <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                <span>Visa & Mastercard</span>
            </div>
        </div>
      </div>
    </div>
  );
}
