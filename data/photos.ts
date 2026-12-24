// Photos shown in the filing cabinet in the lab view's office.
// To add one: put the image file in public/photos/, then add an entry to a folder below.
// A folder with no photos shows as empty, so nothing here is invented.
export type Photo = { file: string; caption: string; year?: string };
export type PhotoFolder = { id: string; label: string; photos: Photo[] };

export const photoFolders: PhotoFolder[] = [
  { id: "research", label: "Research", photos: [] },
  { id: "teaching", label: "Teaching", photos: [] },
  { id: "talks", label: "Talks", photos: [] },
  { id: "sports", label: "Sports", photos: [] },
  { id: "life", label: "Life", photos: [] },
];
