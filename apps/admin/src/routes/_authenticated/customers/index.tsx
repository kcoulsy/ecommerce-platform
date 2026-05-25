import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPageHeader } from "@/components/admin-page-header";
import { PaginationControls } from "@/components/pagination-controls";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCrmContactsQuery } from "@/hooks/use-customers";

export const Route = createFileRoute("/_authenticated/customers/")({
  component: CustomersIndexPage,
});

function CustomersIndexPage() {
  const [status, setStatus] = useState<string>("all");
  const [marketingOptIn, setMarketingOptIn] = useState<string>("all");
  const [search, setSearch] = useState<string>("");

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    fetchPreviousPage,
    hasPreviousPage,
    isLoading,
  } = useCrmContactsQuery({
    type: status === "all" ? undefined : status,
    marketingOptIn: marketingOptIn === "all" ? undefined : marketingOptIn,
    search: search || undefined,
  });

  const contacts = (data?.pages.flatMap((page) => page.data as any[]) ?? []) as any[];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="CRM Contacts"
        description="Manage customers and newsletter subscribers"
        action={{ label: "New Customer", to: "/customers/new" }}
      />

      <div className="flex items-center gap-4">
        <Select value={status} onValueChange={(v) => setStatus(v ?? "all")}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Contact type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All contacts</SelectItem>
            <SelectItem value="customer">Customers</SelectItem>
            <SelectItem value="subscriber">Subscribers</SelectItem>
          </SelectContent>
        </Select>

        <Select value={marketingOptIn} onValueChange={(v) => setMarketingOptIn(v ?? "all")}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Marketing" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All marketing</SelectItem>
            <SelectItem value="true">Opted in</SelectItem>
            <SelectItem value="false">Opted out</SelectItem>
          </SelectContent>
        </Select>

        <Input
          placeholder="Search contacts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name / Email</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Marketing Email</TableHead>
              <TableHead>Marketing SMS</TableHead>
              <TableHead>Linked Account</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[70px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[70px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[60px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                  </TableRow>
                ))
            ) : (
              <>
                {contacts.map((contact) => (
                  <TableRow key={`${contact.type}-${contact.id}`}>
                    <TableCell>
                      <div className="space-y-1">
                        {contact.type === "customer" ? (
                          <Link
                            to="/customers/$customerId"
                            params={{ customerId: contact.customerId }}
                            className="font-medium hover:underline"
                          >
                            {contact.name || contact.email}
                          </Link>
                        ) : (
                          <Link
                            to="/customers/contact/$contactId"
                            params={{ contactId: contact.marketingContactId }}
                            className="font-medium hover:underline"
                          >
                            {contact.name || contact.email}
                          </Link>
                        )}
                        <p className="text-xs text-muted-foreground">{contact.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{contact.type}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={contact.preferences?.acceptsMarketingEmail ? "default" : "secondary"}>
                        {contact.preferences?.acceptsMarketingEmail ? "Yes" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={contact.preferences?.acceptsMarketingSms ? "default" : "secondary"}>
                        {contact.preferences?.acceptsMarketingSms ? "Yes" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell>{contact.linkedUserId ? "Linked" : "Not linked"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{contact.status}</Badge>
                    </TableCell>
                    <TableCell>{contact.createdAt ? new Date(contact.createdAt).toLocaleDateString() : "—"}</TableCell>
                  </TableRow>
                ))}
                {contacts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No contacts found.
                    </TableCell>
                  </TableRow>
                )}
              </>
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationControls
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
        onNext={() => fetchNextPage()}
        onPrevious={() => fetchPreviousPage()}
        isLoading={isFetchingNextPage}
      />
    </div>
  );
}
