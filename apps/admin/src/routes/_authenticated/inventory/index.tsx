import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useInventoryQuery, useAdjustInventoryMutation } from "@/hooks/use-inventory";
import { AdminPageHeader } from "@/components/admin-page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useForm } from "@tanstack/react-form";
import z from "zod";

export const Route = createFileRoute("/_authenticated/inventory/")({
  component: InventoryPage,
});

function InventoryPage() {
  const [lowStock, setLowStock] = useState(false);
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status, isLoading } =
    useInventoryQuery({ lowStock });
  const [adjustVariantId, setAdjustVariantId] = useState<string | null>(null);

  const items = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Inventory" description="Manage inventory levels across variants." />

      <div className="flex items-center space-x-2">
        <Checkbox
          id="low-stock"
          checked={lowStock}
          onCheckedChange={(checked) => setLowStock(!!checked)}
        />
        <Label htmlFor="low-stock" className="cursor-pointer text-sm font-medium">
          Low Stock Only
        </Label>
      </div>

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Variant SKU</TableHead>
              <TableHead>Product Name</TableHead>
              <TableHead>On Hand</TableHead>
              <TableHead>Reserved</TableHead>
              <TableHead>Policy</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <>
                {Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-32" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-12" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-12" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="ml-auto h-8 w-16" />
                    </TableCell>
                  </TableRow>
                ))}
              </>
            )}
            {status === "error" && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-destructive">
                  Failed to load inventory.
                </TableCell>
              </TableRow>
            )}
            {items.length === 0 && !isLoading && status === "success" && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No inventory items found.
                </TableCell>
              </TableRow>
            )}
            {items.map((item) => (
              <TableRow key={item.variantId}>
                <TableCell className="font-medium">{item.variantSku}</TableCell>
                <TableCell>{item.productName}</TableCell>
                <TableCell>{item.quantityOnHand}</TableCell>
                <TableCell>{item.quantityReserved}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{item.inventoryPolicy}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => setAdjustVariantId(item.variantId)}>
                    Adjust
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {hasNextPage && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationNext
                onClick={() => fetchNextPage()}
                className={isFetchingNextPage ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <AdjustInventoryDialog
        variantId={adjustVariantId}
        open={!!adjustVariantId}
        onClose={() => setAdjustVariantId(null)}
      />
    </div>
  );
}

function AdjustInventoryDialog({
  variantId,
  open,
  onClose,
}: {
  variantId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const adjust = useAdjustInventoryMutation();

  const form = useForm({
    defaultValues: {
      delta: 0,
      reason: "",
    },
    onSubmit: async ({ value }) => {
      if (!variantId) return;
      try {
        await adjust.mutateAsync({ variantId, data: value });
        toast.success("Inventory adjusted");
        onClose();
        form.reset();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to adjust inventory");
      }
    },
    validators: {
      onSubmit: z.object({
        delta: z.number().int().refine((value) => value !== 0, "Adjustment cannot be zero"),
        reason: z.string().min(1, "Reason is required"),
      }),
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust Inventory</DialogTitle>
          <DialogDescription>Update the quantity for this variant.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field name="delta">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Quantity Adjustment</Label>
                <Input
                  id={field.name}
                  name={field.name}
                  type="number"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                />
                {field.state.meta.errors.map((error) => (
                  <p key={error?.message} className="text-destructive text-xs">
                    {error?.message}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Field name="reason">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Reason</Label>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {field.state.meta.errors.map((error) => (
                  <p key={error?.message} className="text-destructive text-xs">
                    {error?.message}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <DialogFooter>
            <Button type="submit" disabled={adjust.isPending}>
              {adjust.isPending ? "Saving..." : "Save Adjustment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
