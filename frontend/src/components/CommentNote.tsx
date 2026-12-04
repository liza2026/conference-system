/** Комментарий организатора к решению по заявке */
export default function CommentNote({ comment }: { comment: string | null }) {
  if (!comment) return null
  return (
    <section className="comment-note">
      <h3>Комментарий организатора</h3>
      <p>{comment}</p>
    </section>
  )
}