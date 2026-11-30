const createSignedUrl = jest.fn();
jest.mock("../../api/client", () => ({
  supabase: {
    storage: { from: () => ({ createSignedUrl }) },
    auth: { getUser: jest.fn(async () => ({ data: { user: null } })) },
    rpc: jest.fn(),
  },
}));
import { signedImageUrl, forgetImageUrl } from "../../api/family";

describe("روابط صور المحادثة الموقّعة", () => {
  beforeEach(() => {
    createSignedUrl.mockReset();
    createSignedUrl.mockResolvedValue({ data: { signedUrl: "https://files.example/signed" }, error: null });
  });

  it("المصغّرة تطلب تحويل الحجم وتُخزَّن مؤقتًا فلا يتكرر التوقيع", async () => {
    expect(await signedImageUrl("chat/a.jpg", true)).toBe("https://files.example/signed");
    expect(createSignedUrl).toHaveBeenCalledWith("chat/a.jpg", 3600, { transform: { width: 480, height: 480, resize: "cover", quality: 60 } });
    await signedImageUrl("chat/a.jpg", true);
    expect(createSignedUrl).toHaveBeenCalledTimes(1);
  });

  it("الكاملة بلا تحويل ولها كاش مستقل عن المصغّرة", async () => {
    await signedImageUrl("chat/b.jpg");
    expect(createSignedUrl).toHaveBeenCalledWith("chat/b.jpg", 3600, undefined);
    await signedImageUrl("chat/b.jpg", true);
    expect(createSignedUrl).toHaveBeenCalledTimes(2);
  });

  it("نسيان الرابط يجبر إعادة التوقيع", async () => {
    await signedImageUrl("chat/c.jpg");
    forgetImageUrl("chat/c.jpg");
    await signedImageUrl("chat/c.jpg");
    expect(createSignedUrl).toHaveBeenCalledTimes(2);
  });

  it("فشل التوقيع لا يُخزَّن مؤقتًا فيعاد الطلب", async () => {
    createSignedUrl.mockResolvedValueOnce({ data: null, error: new Error("boom") });
    expect(await signedImageUrl("chat/d.jpg")).toBeNull();
    expect(await signedImageUrl("chat/d.jpg")).toBe("https://files.example/signed");
    expect(createSignedUrl).toHaveBeenCalledTimes(2);
  });

  it("الطلبات المتزامنة لنفس المسار تتشارك توقيعًا واحدًا", async () => {
    const [a, b] = await Promise.all([signedImageUrl("chat/e.jpg", true), signedImageUrl("chat/e.jpg", true)]);
    expect(a).toBe("https://files.example/signed");
    expect(b).toBe("https://files.example/signed");
    expect(createSignedUrl).toHaveBeenCalledTimes(1);
  });
});
