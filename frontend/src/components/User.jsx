import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import UserForm from "./UserForm";
import api from "../services/api.js";

const API_URL = "/users";
const buttonClass =
  "inline-flex h-11 items-center rounded-xl bg-[#24476A] hover:bg-[#1E3A5F] px-4 text-sm font-semibold text-[#FFFFFF] shadow-[0_8px_24px_rgba(36,71,106,.2)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(36,71,106,.32)]";

const User = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [users, setUsers] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(API_URL)
      .then(({ data }) => setUsers(data))
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ??
            "Unable to load users. Check that the API server is running."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const closeForm = () => {
    setEditingUser(null);
    setIsFormOpen(false);
  };

  const handleSave = (formData) => {
    setError("");

    if (editingUser) {
      return api
        .put(`${API_URL}/${editingUser.id}`, formData)
        .then(({ data }) => {
          const updatedUser = data.Updateduser;

          setUsers((currentUsers) =>
            currentUsers.map((user) =>
              user.id === updatedUser.id ? updatedUser : user
            )
          );

          closeForm();
        })
        .catch((requestError) => {
          setError(
            requestError.response?.data?.message ?? "Unable to save the user."
          );
        });
    }

    return api
      .post(API_URL, formData)
      .then(({ data }) => {
        setUsers(data);
        closeForm();
      })
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ?? "Unable to save the user."
        );
      });
  };

  const handleDelete = (user) => {
    if (!window.confirm(`Delete "${user.username}"?`)) return;

    setError("");

    return api
      .delete(`${API_URL}/${user.id}`)
      .then(({ data }) => {
        setUsers(data.users);

        if (editingUser?.id === user.id) {
          closeForm();
        }
      })
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ?? "Unable to delete the user."
        );
      });
  };

  const filteredUsers = users.filter((user) =>
    [user.username, user.email, user.phonenumber]
      .some((value) => String(value ?? "").toLowerCase().includes(searchQuery))
  );

  return (
    <main className="page-enter mx-auto max-w-[1440px] px-6 py-8 text-[#1E293B] lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-semibold text-[#24476A]">Workspace</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">Users</h1>
        </div>

        {!isFormOpen && (
          <button
            type="button"
            onClick={() => {
              setEditingUser(null);
              setIsFormOpen(true);
            }}
            className={buttonClass}
          >
            + New User
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
        >
          {error}
        </p>
      )}

      {isFormOpen && (
        <UserForm
          key={editingUser?.id ?? "new"}
          user={editingUser}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {!isFormOpen && (
        <>
          {loading ? (
            <p className="text-sm text-[#64748B]">Loading users...</p>
          ) : users.length > 0 && filteredUsers.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredUsers.map((user) => (
                <article
                  key={user.id}
                  className="flex min-h-[158px] flex-col rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-[0_8px_30px_rgba(0,0,0,.18)] transition duration-200 hover:-translate-y-1 hover:border-[#CBD5E1] hover:shadow-[0_16px_35px_rgba(92,64,160,.12)]"
                >
                  <h2 className="mb-3 text-base font-semibold text-[#1E293B]">
                    {user.username}
                  </h2>

                  <p className="mb-2 break-all text-sm text-[#64748B]">
                    {user.email}
                  </p>
                  <p className="mt-auto text-sm text-[#64748B]">
                    {user.phonenumber}
                  </p>

                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUser(user);
                        setIsFormOpen(true);
                      }}
                      className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#24476A] transition-colors hover:border-[#CBD5E1] hover:bg-[#EFF6FF]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(user)}
                      className="rounded-lg border border-rose-200 bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            !error && (
              <p className="text-sm text-[#64748B]">
                {users.length > 0 ? "No users match your search." : "No users yet."}
              </p>
            )
          )}
        </>
      )}
    </main>
  );
};

export default User;