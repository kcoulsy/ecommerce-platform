import { useEffect, useMemo, useState } from "react";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  FolderTreeIcon,
  LinkIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { useCategoriesQuery } from "@/hooks/use-catalog";
import { useUpdateNavigationStructureMutation } from "@/hooks/use-navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type LinkTargetType = "url" | "category";
type MenuLocation = "header" | "footer";

type EditableLink = {
  id: string;
  label: string;
  url: string;
  targetType: LinkTargetType;
  targetId: string;
  active: boolean;
  groups: EditableGroup[];
};

type EditableGroup = {
  id: string;
  title: string;
  active: boolean;
  links: EditableLink[];
};

type NavigationStructureEditorProps = {
  menu: {
    id: string;
    location: MenuLocation;
    links?: unknown[];
    groups?: unknown[];
  };
};

type CategoryOption = {
  id: string;
  name: string;
  slug: string;
};

const emptyId = () => `draft_${crypto.randomUUID()}`;

export function NavigationStructureEditor({ menu }: NavigationStructureEditorProps) {
  const categoriesQuery = useCategoriesQuery();
  const updateStructure = useUpdateNavigationStructureMutation();
  const categories = (categoriesQuery.data?.data ?? []) as CategoryOption[];
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [String(category.id), category])),
    [categories],
  );

  const [links, setLinks] = useState<EditableLink[]>([]);
  const [groups, setGroups] = useState<EditableGroup[]>([]);

  useEffect(() => {
    setLinks(((menu.links ?? []) as Record<string, unknown>[]).map(parseLink));
    setGroups(((menu.groups ?? []) as Record<string, unknown>[]).map(parseGroup));
  }, [menu.id, menu.links, menu.groups]);

  const isHeader = menu.location === "header";
  const visibleGroups = isHeader ? links.flatMap((link) => link.groups) : groups;
  const linkCount = isHeader
    ? links.reduce(
        (count, link) =>
          count + 1 + link.groups.reduce((groupCount, group) => groupCount + group.links.length, 0),
        0,
      )
    : groups.reduce((count, group) => count + group.links.length, 0);

  async function saveStructure() {
    const validationError = validateStructure(isHeader ? links : groups);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    try {
      await updateStructure.mutateAsync({
        id: menu.id,
        data: isHeader
          ? { links: links.map(serializeHeaderLink), groups: [] }
          : { links: [], groups: groups.map(serializeGroup) },
      });
      toast.success("Navigation structure saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save navigation structure");
    }
  }

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>Menu Structure</CardTitle>
            <CardDescription>
              {isHeader
                ? "Build top links and hover mega-menu groups."
                : "Build footer columns and links."}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{linkCount} links</Badge>
            <Badge variant="secondary">{visibleGroups.length} groups</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isHeader ? (
          <div className="space-y-3">
            {links.length === 0 ? (
              <EmptyStructure label="No top links yet." />
            ) : (
              links.map((link, index) => (
                <HeaderLinkEditor
                  key={link.id}
                  link={link}
                  index={index}
                  categories={categories}
                  categoryById={categoryById}
                  canMoveUp={index > 0}
                  canMoveDown={index < links.length - 1}
                  onChange={(next) => setLinks(updateItem(links, index, next))}
                  onRemove={() => setLinks(links.filter((_, i) => i !== index))}
                  onMoveUp={() => setLinks(moveItem(links, index, index - 1))}
                  onMoveDown={() => setLinks(moveItem(links, index, index + 1))}
                />
              ))
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLinks([...links, createLink()])}
            >
              <PlusIcon />
              Top Link
            </Button>
          </div>
        ) : (
          <GroupListEditor
            groups={groups}
            categories={categories}
            categoryById={categoryById}
            onChange={setGroups}
          />
        )}

        <div className="flex justify-end border-t pt-4">
          <Button type="button" onClick={saveStructure} disabled={updateStructure.isPending}>
            <SaveIcon />
            {updateStructure.isPending ? "Saving..." : "Save Structure"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function HeaderLinkEditor({
  link,
  index,
  categories,
  categoryById,
  canMoveUp,
  canMoveDown,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  link: EditableLink;
  index: number;
  categories: CategoryOption[];
  categoryById: Map<string, CategoryOption>;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (link: EditableLink) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  return (
    <div className="space-y-3 border bg-card p-3 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium">
          <LinkIcon className="size-4" />
          Top Link {index + 1}
        </div>
        <EditorActions
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          onRemove={onRemove}
        />
      </div>
      <LinkFields
        link={link}
        categories={categories}
        categoryById={categoryById}
        onChange={onChange}
      />
      <div className="space-y-2 border-l pl-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <FolderTreeIcon className="size-4" />
            Hover Mega Menu
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange({ ...link, groups: [...link.groups, createGroup()] })}
          >
            <PlusIcon />
            Group
          </Button>
        </div>
        {link.groups.length === 0 ? (
          <EmptyStructure label="No hover groups for this top link." />
        ) : (
          <GroupListEditor
            groups={link.groups}
            categories={categories}
            categoryById={categoryById}
            onChange={(groups) => onChange({ ...link, groups })}
          />
        )}
      </div>
    </div>
  );
}

function GroupListEditor({
  groups,
  categories,
  categoryById,
  onChange,
}: {
  groups: EditableGroup[];
  categories: CategoryOption[];
  categoryById: Map<string, CategoryOption>;
  onChange: (groups: EditableGroup[]) => void;
}) {
  return (
    <div className="space-y-3">
      {groups.length === 0 ? (
        <EmptyStructure label="No groups yet." />
      ) : (
        groups.map((group, index) => (
          <GroupEditor
            key={group.id}
            group={group}
            index={index}
            categories={categories}
            categoryById={categoryById}
            canMoveUp={index > 0}
            canMoveDown={index < groups.length - 1}
            onChange={(next) => onChange(updateItem(groups, index, next))}
            onRemove={() => onChange(groups.filter((_, i) => i !== index))}
            onMoveUp={() => onChange(moveItem(groups, index, index - 1))}
            onMoveDown={() => onChange(moveItem(groups, index, index + 1))}
          />
        ))
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...groups, createGroup()])}
      >
        <PlusIcon />
        Group
      </Button>
    </div>
  );
}

function GroupEditor({
  group,
  index,
  categories,
  categoryById,
  canMoveUp,
  canMoveDown,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  group: EditableGroup;
  index: number;
  categories: CategoryOption[];
  categoryById: Map<string, CategoryOption>;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (group: EditableGroup) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  return (
    <div className="space-y-3 border bg-background p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium">
          <FolderTreeIcon className="size-4" />
          Group {index + 1}
        </div>
        <EditorActions
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          onRemove={onRemove}
        />
      </div>
      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          <Label htmlFor={`${group.id}-title`}>Group Title</Label>
          <Input
            id={`${group.id}-title`}
            value={group.title}
            onChange={(event) => onChange({ ...group, title: event.target.value })}
          />
        </div>
        <ActiveToggle
          id={`${group.id}-active`}
          checked={group.active}
          onCheckedChange={(active) => onChange({ ...group, active })}
        />
      </div>
      <div className="space-y-2">
        {group.links.length === 0 ? (
          <EmptyStructure label="No links in this group." />
        ) : (
          group.links.map((link, linkIndex) => (
            <div key={link.id} className="space-y-3 border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <LinkIcon className="size-4" />
                  Link {linkIndex + 1}
                </div>
                <EditorActions
                  canMoveUp={linkIndex > 0}
                  canMoveDown={linkIndex < group.links.length - 1}
                  onMoveUp={() =>
                    onChange({ ...group, links: moveItem(group.links, linkIndex, linkIndex - 1) })
                  }
                  onMoveDown={() =>
                    onChange({ ...group, links: moveItem(group.links, linkIndex, linkIndex + 1) })
                  }
                  onRemove={() =>
                    onChange({ ...group, links: group.links.filter((_, i) => i !== linkIndex) })
                  }
                />
              </div>
              <LinkFields
                link={link}
                categories={categories}
                categoryById={categoryById}
                onChange={(next) =>
                  onChange({
                    ...group,
                    links: group.links.map((item, i) => (i === linkIndex ? next : item)),
                  })
                }
              />
            </div>
          ))
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange({ ...group, links: [...group.links, createLink()] })}
        >
          <PlusIcon />
          Link
        </Button>
      </div>
    </div>
  );
}

function LinkFields({
  link,
  categories,
  categoryById,
  onChange,
}: {
  link: EditableLink;
  categories: CategoryOption[];
  categoryById: Map<string, CategoryOption>;
  onChange: (link: EditableLink) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px_minmax(0,1fr)_auto]">
      <div className="space-y-2">
        <Label htmlFor={`${link.id}-label`}>Label</Label>
        <Input
          id={`${link.id}-label`}
          value={link.label}
          onChange={(event) => onChange({ ...link, label: event.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${link.id}-type`}>Type</Label>
        <Select
          value={link.targetType}
          onValueChange={(value) =>
            onChange({
              ...link,
              targetType: value as LinkTargetType,
              url: value === "url" ? link.url : "",
              targetId: value === "category" ? link.targetId : "",
            })
          }
        >
          <SelectTrigger id={`${link.id}-type`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="url">Manual URL</SelectItem>
            <SelectItem value="category">Category</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {link.targetType === "category" ? (
        <div className="space-y-2">
          <Label htmlFor={`${link.id}-category`}>Category</Label>
          <Select
            value={link.targetId}
            onValueChange={(targetId) => {
              const nextTargetId = targetId ?? "";
              const category = categoryById.get(nextTargetId);
              onChange({
                ...link,
                label: link.label || category?.name || "",
                targetId: nextTargetId,
              });
            }}
          >
            <SelectTrigger id={`${link.id}-category`} className="w-full">
              <SelectValue placeholder={categories.length ? "Select category" : "No categories"} />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor={`${link.id}-url`}>URL</Label>
          <Input
            id={`${link.id}-url`}
            value={link.url}
            placeholder="/shop"
            onChange={(event) => onChange({ ...link, url: event.target.value })}
          />
        </div>
      )}
      <ActiveToggle
        id={`${link.id}-active`}
        checked={link.active}
        onCheckedChange={(active) => onChange({ ...link, active })}
      />
    </div>
  );
}

function ActiveToggle({
  id,
  checked,
  onCheckedChange,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-end gap-2 pb-2">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next === true)}
      />
      <Label htmlFor={id}>Active</Label>
    </div>
  );
}

function EditorActions({
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canMoveUp}
        onClick={onMoveUp}
        aria-label="Move up"
        title="Move up"
      >
        <ChevronUpIcon />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canMoveDown}
        onClick={onMoveDown}
        aria-label="Move down"
        title="Move down"
      >
        <ChevronDownIcon />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onRemove}
        aria-label="Remove"
        title="Remove"
      >
        <Trash2Icon />
      </Button>
    </div>
  );
}

function EmptyStructure({ label }: { label: string }) {
  return (
    <div className="border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
      {label}
    </div>
  );
}

function createLink(): EditableLink {
  return {
    id: emptyId(),
    label: "",
    url: "",
    targetType: "url",
    targetId: "",
    active: true,
    groups: [],
  };
}

function createGroup(): EditableGroup {
  return {
    id: emptyId(),
    title: "",
    active: true,
    links: [],
  };
}

function parseLink(input: Record<string, unknown>): EditableLink {
  const targetType = input.targetType === "category" ? "category" : "url";
  return {
    id: String(input.id ?? emptyId()),
    label: String(input.label ?? ""),
    url: String(input.url ?? ""),
    targetType,
    targetId: String(input.targetId ?? ""),
    active: input.active !== false,
    groups: Array.isArray(input.groups)
      ? (input.groups as Record<string, unknown>[]).map(parseGroup)
      : [],
  };
}

function parseGroup(input: Record<string, unknown>): EditableGroup {
  return {
    id: String(input.id ?? emptyId()),
    title: String(input.title ?? ""),
    active: input.active !== false,
    links: Array.isArray(input.links)
      ? (input.links as Record<string, unknown>[]).map(parseLink)
      : [],
  };
}

function serializeHeaderLink(link: EditableLink, index: number) {
  return {
    ...serializeLink(link, index),
    groups: link.groups.map(serializeGroup),
  };
}

function serializeGroup(group: EditableGroup, index: number) {
  return {
    title: group.title.trim(),
    sortOrder: index,
    active: group.active,
    links: group.links.map(serializeLink),
  };
}

function serializeLink(link: EditableLink, index: number) {
  return {
    label: link.label.trim(),
    url: link.targetType === "url" ? link.url.trim() : undefined,
    targetType: link.targetType,
    targetId: link.targetType === "category" ? link.targetId : undefined,
    sortOrder: index,
    active: link.active,
  };
}

function validateStructure(items: EditableLink[] | EditableGroup[]) {
  const groups = isLinkArray(items) ? items.flatMap((link) => link.groups) : items;
  const links = isLinkArray(items) ? items : [];

  for (const link of [...links, ...groups.flatMap((group) => group.links)]) {
    if (!link.label.trim()) return "Every link needs a label.";
    if (link.targetType === "url" && !link.url.trim()) return "Manual links need a URL.";
    if (link.targetType === "category" && !link.targetId) return "Category links need a category.";
  }

  for (const group of groups) {
    if (!group.title.trim()) return "Every group needs a title.";
  }
}

function isLinkArray(items: EditableLink[] | EditableGroup[]): items is EditableLink[] {
  return items.some((item) => "groups" in item);
}

function updateItem<T>(items: T[], index: number, next: T) {
  return items.map((item, i) => (i === index ? next : item));
}

function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item) next.splice(to, 0, item);
  return next;
}
