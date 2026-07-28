import { useActionState } from "react";

function UseActionStateDemo() {
  async function updateName(prevState, formData) {
    const name = formData.name;

    if (name === "") return "Name is required";

    return "Name updated successfully!";
  }

  const [message, formAction, isPending] = useActionState(updateName, "");

  return (
    <>
      <form action={formAction}>
        <input type="text" name="name" />
        <button type="submit" disabled={isPending}>
          {isPending ? "Updating..." : "Update"}
        </button>
        <p>{message}</p>
      </form>
    </>
  );
}

export default UseActionStateDemo;
