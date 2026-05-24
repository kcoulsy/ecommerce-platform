import type { Meta, StoryObj } from "@storybook/react-vite";
import { toast } from "sonner";

import { Button } from "../primitives/button";
import { Toaster } from "../primitives/sonner";

function SonnerDemo() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => toast.success("Product saved")}>Success</Button>
      <Button variant="outline" onClick={() => toast.error("Something went wrong")}>
        Error
      </Button>
      <Button variant="secondary" onClick={() => toast.info("New update available")}>
        Info
      </Button>
      <Button variant="ghost" onClick={() => toast.warning("Low stock warning")}>
        Warning
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(
            new Promise((resolve) => setTimeout(resolve, 2000)),
            {
              loading: "Saving product...",
              success: "Product saved",
              error: "Failed to save",
            }
          )
        }
      >
        Promise
      </Button>
      <Toaster />
    </div>
  );
}

const meta = {
  title: "Primitives/Sonner",
  component: SonnerDemo,
} satisfies Meta<typeof SonnerDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
