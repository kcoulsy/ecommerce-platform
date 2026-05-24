"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export default function SettingsPage() {
  const [notifications, setNotifications] = useState({
    orderUpdates: true,
    promotions: false,
    newArrivals: true,
    newsletter: true,
  });

  return (
    <div>
      <h2 className="text-2xl font-medium mb-8">Settings</h2>

      <div className="space-y-8">
        {/* Password Change */}
        <div className="bg-card rounded-lg border border-border p-6 lg:p-8">
          <h3 className="text-lg font-medium mb-6">Change Password</h3>
          <form className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input id="currentPassword" type="password" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input id="newPassword" type="password" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input id="confirmPassword" type="password" />
            </div>
            <Button type="submit">Update Password</Button>
          </form>
        </div>

        {/* Notification Preferences */}
        <div className="bg-card rounded-lg border border-border p-6 lg:p-8">
          <h3 className="text-lg font-medium mb-6">Notification Preferences</h3>
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Order Updates</p>
                <p className="text-sm text-muted-foreground">
                  Receive notifications about your order status
                </p>
              </div>
              <Switch
                checked={notifications.orderUpdates}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, orderUpdates: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Promotions & Sales</p>
                <p className="text-sm text-muted-foreground">
                  Get notified about exclusive deals and discounts
                </p>
              </div>
              <Switch
                checked={notifications.promotions}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, promotions: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">New Arrivals</p>
                <p className="text-sm text-muted-foreground">
                  Be the first to know about new products
                </p>
              </div>
              <Switch
                checked={notifications.newArrivals}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, newArrivals: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Newsletter</p>
                <p className="text-sm text-muted-foreground">
                  Weekly digest of design inspiration and tips
                </p>
              </div>
              <Switch
                checked={notifications.newsletter}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, newsletter: checked })
                }
              />
            </div>
          </div>
        </div>

        {/* Delete Account */}
        <div className="bg-card rounded-lg border border-destructive/30 p-6 lg:p-8">
          <h3 className="text-lg font-medium mb-2">Delete Account</h3>
          <p className="text-muted-foreground text-sm mb-4">
            Permanently delete your account and all associated data. This action
            cannot be undone.
          </p>
          <Button variant="destructive">Delete Account</Button>
        </div>
      </div>
    </div>
  );
}
