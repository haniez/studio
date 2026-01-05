import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle } from "lucide-react";
import ItemsTable from "@/components/dashboard/items-table";
import AddItemForm from "@/components/dashboard/add-item-form";
import { mockUser } from "@/lib/data";

export default function DashboardPage() {
  const user = mockUser;

  return (
    <>
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Dashboard</h2>
        <div className="flex items-center space-x-2">
          <AddItemForm user={user} />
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
          <ItemsTable user={user} />
        </CardContent>
      </Card>
    </>
  );
}
