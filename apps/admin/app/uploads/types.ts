export type UploadImageResponse = {
  url: string;
  publicId: string;
};

export type UploadedAsset = UploadImageResponse & {
  fileName: string;
  fileSize: number;
  uploadedAt: string;
};
