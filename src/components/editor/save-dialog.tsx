"use client";

import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { TITLE_MAX_LENGTH } from "@/lib/validation";

interface SaveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTitle: string;
  onSave: (values: { title: string; visibility: "private" | "public" }) => Promise<void>;
}

export function SaveDialog({ open, onOpenChange, defaultTitle, onSave }: SaveDialogProps) {
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    try {
      await onSave({
        title: String(form.get("title") ?? "").trim() || "Untitled equation",
        visibility: form.get("public") === "on" ? "public" : "private",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Save to your library</DialogTitle>
            <DialogDescription>
              Saved equations sync across devices. Public equations get a shareable page.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="save-title">Title</Label>
            <Input
              id="save-title"
              name="title"
              defaultValue={defaultTitle}
              maxLength={TITLE_MAX_LENGTH}
              autoFocus
              required
            />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div className="grid gap-0.5">
              <Label htmlFor="save-public">Public link</Label>
              <p className="text-xs text-muted-foreground">Anyone with the link can view it.</p>
            </div>
            <Switch id="save-public" name="public" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2Icon className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
