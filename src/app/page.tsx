import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Search, ArrowRight, ShoppingCart, BarChart } from 'lucide-react';
import Header from '@/components/header';
import Footer from '@/components/footer';
import Image from 'next/image';
import { placeholderImages } from '@/lib/placeholder-images.json';

const publicProfileImage = placeholderImages.find(p => p.id === 'public-profile-mockup');

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-card">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none font-headline">
                    The search-first bio link for sellers.
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    Stop confusing your customers with endless links. Give them one page and one search box. It's that simple.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Button asChild size="lg">
                    <Link href="/signup">
                      Get Started Free
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/#pricing">View Pricing</Link>
                  </Button>
                </div>
              </div>
              {publicProfileImage && (
                <Image
                  src={publicProfileImage.imageUrl}
                  width={600}
                  height={400}
                  alt="LinkItem public profile page mockup"
                  className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last lg:aspect-square shadow-lg"
                  data-ai-hint={publicProfileImage.imageHint}
                />
              )}
            </div>
          </div>
        </section>

        <section id="features" className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm">Key Features</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-headline">Built for Speed and Simplicity</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  LinkItem strips away the complexity, focusing on the fastest path from promotion to purchase.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:grid-cols-3 mt-12">
              <div className="grid gap-1 text-center">
                 <div className="flex justify-center items-center">
                   <div className="p-3 rounded-full bg-primary/10 text-primary mb-2">
                    <Search className="h-8 w-8" />
                   </div>
                 </div>
                <h3 className="text-lg font-bold font-headline">Search, Not Browse</h3>
                <p className="text-sm text-muted-foreground">Your audience searches for "Item #20" and gets exactly what they're looking for. No distractions.</p>
              </div>
              <div className="grid gap-1 text-center">
                 <div className="flex justify-center items-center">
                   <div className="p-3 rounded-full bg-primary/10 text-primary mb-2">
                    <ShoppingCart className="h-8 w-8" />
                   </div>
                 </div>
                <h3 className="text-lg font-bold font-headline">Smart Link Imports</h3>
                <p className="text-sm text-muted-foreground">Just paste an affiliate link. We automatically fetch the details and generate the correct CTA.</p>
              </div>
              <div className="grid gap-1 text-center">
                 <div className="flex justify-center items-center">
                   <div className="p-3 rounded-full bg-primary/10 text-primary mb-2">
                    <BarChart className="h-8 w-8" />
                   </div>
                 </div>
                <h3 className="text-lg font-bold font-headline">Automatic Numbering</h3>
                <p className="text-sm text-muted-foreground">Items are assigned unique, sequential numbers. Simple for you, simple for your customers.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="w-full py-12 md:py-24 lg:py-32 bg-card">
          <div className="container grid items-center justify-center gap-4 px-4 text-center md:px-6">
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl/tight font-headline">Simple, Transparent Pricing</h2>
              <p className="mx-auto max-w-[600px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                Choose the plan that fits your needs. No hidden fees.
              </p>
            </div>
            <div className="mx-auto w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 pt-12">
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle>Free</CardTitle>
                  <CardDescription>For getting started and trying out the platform.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-4xl font-bold">RM 0<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
                  <ul className="grid gap-2 text-left">
                    <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-accent" />Up to 10 items</li>
                    <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-accent" />1 featured item</li>
                    <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-accent" />LinkItem branding watermark</li>
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button asChild className="w-full" variant="outline">
                    <Link href="/signup">Start for Free</Link>
                  </Button>
                </CardFooter>
              </Card>
              <Card className="border-accent shadow-lg relative">
                <div className="absolute top-0 right-4 -mt-3">
                  <div className="inline-block rounded-full bg-accent px-4 py-1 text-sm font-semibold text-accent-foreground">Most Popular</div>
                </div>
                <CardHeader>
                  <CardTitle>Pro</CardTitle>
                  <CardDescription>For serious sellers who want more power.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-4xl font-bold">RM 9.90<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
                  <ul className="grid gap-2 text-left">
                    <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-accent" />Unlimited items</li>
                    <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-accent" />Up to 3 featured items</li>
                    <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-accent" />Remove branding watermark</li>
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button asChild className="w-full" variant="default">
                     <Link href="/signup">Go Pro</Link>
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
