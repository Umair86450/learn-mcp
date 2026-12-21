# Bad tool and good tool

Both are meant to save a sales note. The bad one is `data` in `src/bad-tool.ts`
(never registered). The good one is `create_note` in `src/server.ts`.

| Part        | `data` (bad)                            | `create_note` (good)                                       |
| ----------- | --------------------------------------- | ---------------------------------------------------------- |
| Name        | says nothing                            | says the action and the thing                              |
| Description | none                                    | what it does and when to use it                            |
| Fields      | `input`, `type`                         | `account`, `channel`, `text`, each explained               |
| Limits      | none                                    | required fields, maximum lengths, fixed list for `channel` |
| Reply       | `ok`                                    | the saved note with its id                                 |
| Annotations | none, so the host must assume the worst | says it writes but deletes nothing                         |

## One request, two tools

The user says: "Note that Ali at Karachi Foods wants a price list on Friday."

- With `data`, the model has to guess that this tool saves notes. It also has to
  guess where the customer's name goes and what `type` means. It may skip the
  tool, or call it with the whole sentence in `input`.
- With `create_note`, the words "note" and "customer" match the name and the
  description. The model fills `account` with "Karachi Foods" and `text` with the
  request. Then it can use the returned id to read or delete the note.

## Why the good one is called correctly more often

The model never reads the code. It chooses from the name, the description and the
schema, so those three have to carry all the meaning.

This comparison is reasoning from the tool definitions, not a measured test.
