import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAttributesQuery, useAttributeOptionsQuery } from "@/hooks/use-catalog";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/attributes/$attributeId")({
  component: AttributeDetailPage,
});

function AttributeDetailPage() {
  const { attributeId } = Route.useParams();
  const { data: attributesData, isLoading: attributesLoading, isError: attributesError, refetch: attributesRefetch } = useAttributesQuery();
  const { data: optionsData, isLoading: optionsLoading, isError: optionsError, refetch: optionsRefetch } = useAttributeOptionsQuery(attributeId);

  const attribute = (attributesData?.data as any[] | undefined)?.find((a) => a.id === attributeId);
  const options = (optionsData?.data ?? []) as any[];

  if (attributesLoading) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Attribute" />
        <Card className="rounded-none ring-1 ring-foreground/10">
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
        <Card className="rounded-none ring-1 ring-foreground/10">
          <CardHeader>
            <Skeleton className="h-5 w-24" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (attributesError) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Attribute" />
        <div className="flex flex-col items-center justify-center gap-2 py-12">
          <p className="text-xs text-destructive">Failed to load attribute.</p>
          <Button variant="outline" size="sm" className="text-xs" onClick={() => attributesRefetch()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!attribute) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Attribute" />
        <p className="text-muted-foreground">Attribute not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title={attribute.name}
        description="Attribute details."
        action={{ label: "Edit", to: `/attributes/${attribute.id}/edit` }}
      />

      <Card className="rounded-none ring-1 ring-foreground/10">
        <CardHeader>
          <CardTitle>Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Slug</span>
            <span>{attribute.slug}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Type</span>
            <span>{attribute.valueType}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Unit</span>
            <span>{attribute.unit || "-"}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-none ring-1 ring-foreground/10">
        <CardHeader>
          <CardTitle>Options</CardTitle>
        </CardHeader>
        <CardContent>
          {optionsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : optionsError ? (
            <div className="flex flex-col items-center justify-center gap-2 py-6">
              <p className="text-xs text-destructive">Failed to load options.</p>
              <Button variant="outline" size="sm" className="text-xs" onClick={() => optionsRefetch()}>
                Retry
              </Button>
            </div>
          ) : options.length === 0 ? (
            <p className="text-muted-foreground text-sm">No options found.</p>
          ) : (
            <div className="rounded-none border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Sort Order</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {options.map((option) => (
                    <TableRow key={option.id}>
                      <TableCell className="font-medium">{option.name}</TableCell>
                      <TableCell>{option.slug}</TableCell>
                      <TableCell>{option.sortOrder}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
