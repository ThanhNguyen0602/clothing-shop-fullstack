// Trang dich sau khi dang nhap: admin/manager vao /management,
// khach hang quay lai trang noi bo da yeu cau (khong cho URL ngoai hoac trang quan tri).
export const getLoginDestination = (role, from) => {
  if (["admin", "manager"].includes(role)) return "/management";

  const internal =
    typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//") &&
    !from.includes("\\");
  const staffOnly = internal && /^\/management(\/|$)/.test(from);

  return internal && !staffOnly ? from : "/";
};
