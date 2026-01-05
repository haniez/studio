'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ItemsTable from "@/components/dashboard/items-table";
import AddItemForm from "@/components/dashboard/add-item-form";
import { useUser } from "@/firebase";

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading || !user) {
    return (
       <div className="flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Dashboard</h2>
        <div className="flex items-center space-x-2">
          <AddItemForm userId={user.uid} />
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Your Items</CardTitle>
          <CardDescription>
            Manage your products here. You can activate, archive, and feature items.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ItemsTable userId={user.uid} />
        </CardContent>
      </Card>
    </>
  );
}
