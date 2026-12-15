"use client";

import { Smartphone } from "lucide-react";
import { Callout } from "@/components/ui/primitives";

/* Pictures live only on the device they were added on (see lib/pictures.ts). These explain that,
   and stand in for pictures that aren't on this device. */

export function DevicePicturesNote({ missing, what }: { missing: number; what: string }) {
  return (
    <>
      <p className="mt-4 text-sm text-muted">
        🔒 <span className="font-semibold text-fg">Your pictures never leave this device.</span> They&apos;re not uploaded anywhere, so only you can see them. On iPhone, add the app to your Home Screen so Safari keeps them safe.
      </p>
      {missing > 0 && (
        <Callout icon="📱" className="mt-3 bg-butter">
          <p className="text-[15px]">
            <span className="font-bold">
              {missing} {missing === 1 ? "picture isn't" : "pictures aren't"} on this device.
            </span>{" "}
            <span className="text-muted">They were added on another phone or computer, or this browser&apos;s data was cleared. Open {what} there, or remove them and add new ones here.</span>
          </p>
        </Callout>
      )}
    </>
  );
}

export function MissingPicture() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-butter/60 p-1 text-center text-faint" title="This picture was added on another device">
      <Smartphone className="h-4 w-4" />
      <span className="text-[10px] font-semibold leading-tight">Other device</span>
    </div>
  );
}
