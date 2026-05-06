export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="mt-auto py-4 px-4 text-center text-white text-sm"
      style={{ backgroundColor: "#987C3E" }}
      role="contentinfo"
    >
      <p className="opacity-80">
        © {year} ركين · Rakeen. جميع الحقوق محفوظة.
      </p>
    </footer>
  );
}
