"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { ShuffleIcon, Trash2Icon } from "lucide-react"
import { nanoid } from "nanoid"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"

import { createBot, deleteBot, updateBot } from "@/actions/bot"
import { ChatAvatar } from "@/components/chat-avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import {
  createBotSchema,
  updateBotSchema,
  type Bot,
  type CreateBotInput,
} from "@/lib/db/schema"

const FORM_ID = "bot-form"

// One click fills in the job and how the bot should work.
const TEMPLATES = [
  {
    job: "Research assistant",
    instructions:
      "Answer briefly, cite sources, and ask before running anything destructive.",
  },
  {
    job: "Code reviewer",
    instructions:
      "Point out bugs and risky changes first, then style. Suggest concrete fixes.",
  },
  {
    job: "Writing editor",
    instructions:
      "Tighten wording and fix grammar. Keep the author's voice and explain big changes.",
  },
  {
    job: "Tutor",
    instructions:
      "Explain step by step, check understanding with a question, and never just give the answer.",
  },
] as const

type EditableBot = Pick<Bot, "id" | "name" | "avatar" | "job" | "instructions">

// Called on every open, so a new bot always gets a fresh face.
function defaultValues(bot?: EditableBot): CreateBotInput {
  if (!bot) return { name: "", avatar: nanoid(), job: "", instructions: "" }
  return {
    name: bot.name,
    avatar: bot.avatar,
    job: bot.job,
    instructions: bot.instructions ?? "",
  }
}

export function BotDialog({
  bot,
  trigger,
  open: openProp,
  onOpenChange,
}: {
  /** Edits this bot. Leave out to create a new one. */
  bot?: EditableBot
  /** Opens the dialog on click. Leave out when the parent controls `open`. */
  trigger?: React.ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)
  const open = openProp ?? uncontrolledOpen
  const [isPending, startTransition] = React.useTransition()
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [isDeleting, startDeleteTransition] = React.useTransition()
  const router = useRouter()

  const form = useForm({
    // Both schemas pick the same fields; editing validates with its own.
    resolver: zodResolver(bot ? updateBotSchema : createBotSchema),
    defaultValues: defaultValues(bot),
  })

  function setOpen(next: boolean) {
    // Start blank with a fresh face, or from the bot's saved values.
    if (next) form.reset(defaultValues(bot))
    if (openProp === undefined) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  // A parent that controls `open` opens the dialog without calling setOpen,
  // so also reset once it has finished closing.
  function handleOpenChangeComplete(isOpen: boolean) {
    if (!isOpen) form.reset(defaultValues(bot))
  }

  function applyTemplate(template: (typeof TEMPLATES)[number]) {
    form.setValue("job", template.job, { shouldValidate: true })
    form.setValue("instructions", template.instructions, {
      shouldValidate: true,
    })
  }

  function onSubmit(data: CreateBotInput) {
    startTransition(async () => {
      const result = bot ? await updateBot(bot.id, data) : await createBot(data)
      if ("error" in result) {
        toast.add({
          title: bot ? "Couldn't save the bot" : "Couldn't create the bot",
          description: result.error,
        })
        return
      }
      toast.add({
        title: bot
          ? `Saved changes to ${result.bot.name}`
          : `${result.bot.name} is ready`,
      })
      setOpen(false)
    })
  }

  function onDelete() {
    if (!bot) return
    startDeleteTransition(async () => {
      const result = await deleteBot(bot.id)
      if ("error" in result) {
        toast.add({
          title: "Couldn't delete the bot",
          description: result.error,
        })
        return
      }
      toast.add({ title: `${result.bot.name} was deleted` })
      setConfirmOpen(false)
      setOpen(false)
      // Its chat is gone, so leave the page that showed it.
      router.push("/")
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={handleOpenChangeComplete}
    >
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{bot ? "Edit bot" : "New bot"}</DialogTitle>
          <DialogDescription>
            {bot
              ? "Change its face, name, or job."
              : "Give it a face, a name, and a job to do."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((template) => (
            <Button
              key={template.job}
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => applyTemplate(template)}
            >
              {template.job}
            </Button>
          ))}
        </div>

        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="avatar"
              control={form.control}
              render={({ field }) => (
                <Item size="xs">
                  <ItemMedia>
                    <ChatAvatar seed={field.value} className="size-10" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>Face</ItemTitle>
                    <ItemDescription>
                      Shuffle until you find one you like.
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => field.onChange(nanoid())}
                    >
                      <ShuffleIcon data-icon="inline-start" />
                      Shuffle
                    </Button>
                  </ItemActions>
                </Item>
              )}
            />
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${FORM_ID}-name`}>Name</FieldLabel>
                  <Input
                    {...field}
                    id={`${FORM_ID}-name`}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ada"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="job"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${FORM_ID}-job`}>Job</FieldLabel>
                  <Input
                    {...field}
                    id={`${FORM_ID}-job`}
                    aria-invalid={fieldState.invalid}
                    placeholder="Research assistant"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="instructions"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${FORM_ID}-instructions`}>
                    How it should work
                  </FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id={`${FORM_ID}-instructions`}
                    aria-invalid={fieldState.invalid}
                    placeholder="Answer briefly, cite sources, and ask before running anything destructive."
                    className="min-h-24"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </form>

        <DialogFooter>
          {bot && (
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <Button
                type="button"
                variant="destructive"
                className="sm:mr-auto"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2Icon data-icon="inline-start" />
                Delete
              </Button>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {bot.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This deletes the bot and its chat, including every message.
                    You can&apos;t undo this.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isDeleting}>
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={isDeleting}
                    onClick={onDelete}
                  >
                    {isDeleting && <Spinner data-icon="inline-start" />}
                    Delete bot
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <Button type="submit" form={FORM_ID} disabled={isPending}>
            {isPending && <Spinner data-icon="inline-start" />}
            {bot ? "Save changes" : "Create bot"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
