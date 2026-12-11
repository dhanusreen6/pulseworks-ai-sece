import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api.js";
import socket from "../services/socket.js";
import { useAuth } from "./AuthContext.jsx";

const WorkspaceContext = createContext(null);
const selectedWorkspaceStorageKey = "selectedWorkspaceId";

export const WorkspaceProvider = ({ children }) => {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspaceId, setSelectedWorkspaceIdState] = useState(
    () => localStorage.getItem(selectedWorkspaceStorageKey) ?? ""
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchWorkspaces = useCallback(async () => {
    const { data } = await api.get("/workspaces");
    if (!Array.isArray(data)) {
      throw new Error("The workspace service returned an invalid response.");
    }

    return data;
  }, []);

  const addWorkspace = useCallback((workspace) => {
    if (!workspace?._id) return;

    setWorkspaces((current) => {
      const exists = current.some((item) => item._id === workspace._id);
      return exists
        ? current.map((item) => item._id === workspace._id ? workspace : item)
        : [...current, workspace];
    });
    setSelectedWorkspaceIdState((currentId) => {
      if (currentId) return currentId;
      localStorage.setItem(selectedWorkspaceStorageKey, workspace._id);
      return workspace._id;
    });
  }, []);

  const applyWorkspaces = useCallback((data) => {
    setWorkspaces(data);
    setSelectedWorkspaceIdState((currentId) => {
      const selected = data.find((workspace) => workspace._id === currentId);
      const nextId = selected?._id ?? data[0]?._id ?? "";

      if (nextId) {
        localStorage.setItem(selectedWorkspaceStorageKey, nextId);
      } else {
        localStorage.removeItem(selectedWorkspaceStorageKey);
      }

      return nextId;
    });
  }, []);

  const loadWorkspaces = useCallback(async () => {
    setError("");
    setIsLoading(true);

    try {
      applyWorkspaces(await fetchWorkspaces());
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ??
          requestError.message ??
          "Unable to load your workspaces."
      );
    } finally {
      setIsLoading(false);
    }
  }, [applyWorkspaces, fetchWorkspaces]);

  useEffect(() => {
    if (!user) return undefined;

    socket.on("workspace_created", addWorkspace);
    return () => socket.off("workspace_created", addWorkspace);
  }, [addWorkspace, user]);

  useEffect(() => {
    let active = true;
    fetchWorkspaces()
      .then((data) => {
        if (active) applyWorkspaces(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ??
              requestError.message ??
              "Unable to load your workspaces."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyWorkspaces, fetchWorkspaces]);

  const setSelectedWorkspaceId = useCallback((workspaceId) => {
    setSelectedWorkspaceIdState(workspaceId);
    if (workspaceId) {
      localStorage.setItem(selectedWorkspaceStorageKey, workspaceId);
    } else {
      localStorage.removeItem(selectedWorkspaceStorageKey);
    }
  }, []);

  const createWorkspace = useCallback(async (name) => {
    const { data } = await api.post("/workspaces", { name });
    addWorkspace(data);
    setSelectedWorkspaceId(data._id);
    setError("");
    return data;
  }, [addWorkspace, setSelectedWorkspaceId]);

  const selectedWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace._id === selectedWorkspaceId) ?? null,
    [workspaces, selectedWorkspaceId]
  );

  const value = useMemo(
    () => ({
      workspaces,
      selectedWorkspace,
      selectedWorkspaceId,
      setSelectedWorkspaceId,
      createWorkspace,
      loadWorkspaces,
      isLoading,
      error,
    }),
    [
      workspaces,
      selectedWorkspace,
      selectedWorkspaceId,
      setSelectedWorkspaceId,
      createWorkspace,
      loadWorkspaces,
      isLoading,
      error,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }

  return context;
};
