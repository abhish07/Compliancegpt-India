import { FilePart } from "../services/geminiService";

export const fileToGenerativePart = async (file: File): Promise<FilePart> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => {
      const base64Data = reader.result as string;
      const base64 = base64Data.split(",")[1];

      resolve({
        inlineData: {
          data: base64,
          mimeType: file.type,
        },
      });
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};
