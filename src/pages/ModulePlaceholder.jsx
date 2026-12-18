
import { useLocation } from "react-router-dom";

export default function ModulePlaceholder() {
  const location = useLocation();

  const title = location.pathname
    .split("/")
    .filter(Boolean)
    .pop()
    ?.replace("-", " ");

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8">
      <h1 className="text-2xl font-bold capitalize text-slate-800">
        {title || "Module"}
      </h1>
      <p className="mt-2 text-slate-500">
        This module is being configured.
      </p>
    </div>
  );
}
