import * as React from "react"
import { cn } from "@/lib/utils"

function Separator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("w-full border-t border-border", className)}
      {...props}
    />
  )
}

export { Separator }


