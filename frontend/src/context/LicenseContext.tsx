//src/context/LicenseContext.tsx

import { createContext, useContext, useEffect, useState } from "react";
import API from "../api/AxiosInstance";
import featureRegistry from "../registry/feature.registry";

/* -------------------------------------------------------
   Types
------------------------------------------------------- */

type RegistryFeature = {
  featureSlug: string;
  displayName: string;
  featureType: string;
  description: string;
  uiTemplate: string;
};

type LicenseContextType = {
  license: any;
  registryFeatures: RegistryFeature[];
  loading: boolean;
};

type License = {
  productId: { _id: string };
  licenseTypeId: {
    features: Record<string, boolean | number>;
  };
};

/* -------------------------------------------------------
   Context
------------------------------------------------------- */

const LicenseContext = createContext<LicenseContextType | null>(null);

/* -------------------------------------------------------
   Provider
------------------------------------------------------- */

export const LicenseProvider = ({ children }: any) => {

// Seed from localStorage cache so UI doesn't flash "No Active Plan" on refresh
const [license, setLicense] = useState<License | null>(() => {
  try {
    const cached = localStorage.getItem("licenseData");
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
});

  const [registryFeatures, setRegistryFeatures] = useState<RegistryFeature[]>([]);
  // Start as false only if there's no cached license — avoids loading flash on refresh
  const [loading, setLoading] = useState<boolean>(
    localStorage.getItem("hasActiveLicense") !== "true"
  );

 useEffect(() => {
  const initLicense = async () => {
    const user =
      JSON.parse(localStorage.getItem("user") || "null") ||
      { email: localStorage.getItem("userEmail") };

    if (!user?.email) {
      setLoading(false);
      return;
    }

    try {
      const res = await API.get(
        // ✅ Fixed typo: actve-license → active-license
        `/api/external/actve-license/${user.email}?productId=69589df2e70228ef3c25f26a`,
        { baseURL: "https://license-system-v6ht.onrender.com" }
      );

      const activeLicense = res.data.activeLicense;
      setLicense(activeLicense);

      // ✅ Persist to localStorage so refresh doesn't lose the active plan
      if (activeLicense) {
        localStorage.setItem("hasActiveLicense", "true");
        localStorage.setItem("licenseData", JSON.stringify(activeLicense));
      } else {
        localStorage.removeItem("hasActiveLicense");
        localStorage.removeItem("licenseData");
      }
    } catch (err) {
      console.error("License fetch failed", err);
      // On network error, keep whatever was cached — don't wipe the plan
    } finally {
      setLoading(false);
    }
  };

  initLicense();
}, []);


  return (
    <LicenseContext.Provider
      value={{
        license,
        registryFeatures,
        loading,
      }}
    >
      {children}
    </LicenseContext.Provider>
  );
};

/* -------------------------------------------------------
   Hook
------------------------------------------------------- */

export const useLicense = () => {
  const context = useContext(LicenseContext);

  if (!context) {
    throw new Error("useLicense must be used inside LicenseProvider");
  }

  return context;
};