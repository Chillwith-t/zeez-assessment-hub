# Student and result deletion

The admin pages call the `admin-delete-record` Edge Function. Deploy it to the same Supabase project used by the app before using the delete buttons.

```bash
supabase functions deploy admin-delete-record
```

The function uses the `exam_attempts` table and the `student_id` column described in `schema-foundation.sql`. Deleting an attempt also deletes its `exam_answers` through the foreign key cascade. Student deletion removes their attempts and then their authentication account. The profile and student rows must cascade from the account as shown in the foundation schema.

The app's `list-results` response must use the attempt ID as `result.id`. If the deployed database stores results in a different table, adapt the function to that schema before deployment. The function reports an error if an account deletion fails after its attempts have been removed.
