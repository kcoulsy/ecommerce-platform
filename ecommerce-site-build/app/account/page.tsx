"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Mock user data
const mockUser = {
  name: "Sarah Johnson",
  email: "sarah.johnson@example.com",
  phone: "+1 (555) 123-4567",
  avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
};

export default function AccountProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(mockUser);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, this would save to the backend
    setIsEditing(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-medium">Profile</h2>
        {!isEditing && (
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            Edit Profile
          </Button>
        )}
      </div>

      <div className="bg-card rounded-lg border border-border p-6 lg:p-8">
        <form onSubmit={handleSubmit}>
          {/* Avatar */}
          <div className="flex items-center gap-6 mb-8 pb-8 border-b border-border">
            <div className="relative">
              <div className="h-24 w-24 rounded-full overflow-hidden bg-muted">
                <Image
                  src={formData.avatar}
                  alt={formData.name}
                  width={96}
                  height={96}
                  className="object-cover"
                />
              </div>
              {isEditing && (
                <button
                  type="button"
                  className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
                  aria-label="Change avatar"
                >
                  <Camera className="h-4 w-4" />
                </button>
              )}
            </div>
            <div>
              <h3 className="text-lg font-medium">{formData.name}</h3>
              <p className="text-muted-foreground">Member since 2024</p>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                {isEditing ? (
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                ) : (
                  <p className="text-foreground py-2">{formData.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                {isEditing ? (
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />
                ) : (
                  <p className="text-foreground py-2">{formData.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                {isEditing ? (
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                  />
                ) : (
                  <p className="text-foreground py-2">{formData.phone}</p>
                )}
              </div>
            </div>

            {isEditing && (
              <div className="flex gap-4 pt-4">
                <Button type="submit">Save Changes</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFormData(mockUser);
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Saved Addresses */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium">Saved Addresses</h3>
          <Button variant="outline" size="sm">
            Add Address
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-card rounded-lg border border-border p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium">Home</p>
                <p className="text-muted-foreground text-sm mt-1">
                  123 Main Street, Apt 4B
                  <br />
                  New York, NY 10001
                  <br />
                  United States
                </p>
              </div>
              <span className="text-xs bg-secondary px-2 py-1 rounded">Default</span>
            </div>
          </div>

          <div className="bg-card rounded-lg border border-border p-4">
            <div>
              <p className="font-medium">Office</p>
              <p className="text-muted-foreground text-sm mt-1">
                456 Business Ave, Floor 12
                <br />
                New York, NY 10002
                <br />
                United States
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
