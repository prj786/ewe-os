// How a disk reads on the Disk screen and the Summary. lsblk speaks in
// "476.9G" and leaves MODEL empty for virtual disks; until 0.19 the screen
// showed "/dev/vda" above "/dev/vda · virtio" and a bare "40G".

// "476.9G" → "476.9 GB", "1.8T" → "1.8 TB" (lsblk's sizes are binary, as
// every file manager's are; the letter is what people know)
export function diskSize(s) {
  const m = /^([0-9.,]+)\s*([KMGTP])?i?B?$/i.exec(String(s || "").trim());
  if (!m) return String(s || "");
  return m[2] ? `${m[1]} ${m[2].toUpperCase()}B` : `${m[1]} B`;
}

const BUS = { nvme: "NVMe", sata: "SATA", ata: "ATA", usb: "USB", virtio: "Virtual disk", mmc: "Memory card", scsi: "SCSI" };

// the model when lsblk knows it, otherwise what kind of disk it is
export function diskTitle(d) {
  const model = String(d?.model || "").trim();
  if (model) return model;
  const bus = BUS[String(d?.tran || "").toLowerCase()];
  return bus && bus !== "Virtual disk" ? `${bus} disk` : bus || "Disk";
}

// "/dev/nvme0n1 · NVMe" — the path, and the bus when the title did not say it
export function diskDetail(d) {
  const bus = BUS[String(d?.tran || "").toLowerCase()];
  const title = diskTitle(d);
  return bus && !title.startsWith(bus) ? `${d.path} · ${bus}` : d.path;
}
