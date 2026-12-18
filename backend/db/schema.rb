# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_14_090000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "active_storage_attachments", force: :cascade do |t|
    t.string "name", null: false
    t.string "record_type", null: false
    t.bigint "record_id", null: false
    t.bigint "blob_id", null: false
    t.datetime "created_at", null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "active_storage_blobs", force: :cascade do |t|
    t.string "key", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.text "metadata"
    t.string "service_name", null: false
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.datetime "created_at", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "active_storage_variant_records", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

  create_table "conversations", force: :cascade do |t|
    t.string "kind", null: false
    t.bigint "first_user_id"
    t.bigint "second_user_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["first_user_id", "second_user_id"], name: "one_conversation_per_pair", unique: true, where: "((kind)::text = 'private'::text)"
    t.index ["first_user_id"], name: "index_conversations_on_first_user_id"
    t.index ["kind"], name: "one_global_conversation", unique: true, where: "((kind)::text = 'global'::text)"
    t.index ["second_user_id"], name: "index_conversations_on_second_user_id"
    t.check_constraint "kind::text = 'global'::text AND first_user_id IS NULL AND second_user_id IS NULL OR kind::text = 'private'::text AND first_user_id IS NOT NULL AND second_user_id IS NOT NULL AND first_user_id < second_user_id", name: "valid_conversation_participants"
  end

  create_table "friendships", force: :cascade do |t|
    t.bigint "requester_id", null: false
    t.bigint "addressee_id", null: false
    t.string "status", default: "pending", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id)", name: "index_friendships_on_user_pair", unique: true
    t.index ["addressee_id"], name: "index_friendships_on_addressee_id"
    t.index ["requester_id"], name: "index_friendships_on_requester_id"
    t.check_constraint "requester_id <> addressee_id", name: "friendship_between_two_people"
    t.check_constraint "status::text = ANY (ARRAY['pending'::character varying::text, 'accepted'::character varying::text])", name: "valid_friendship_status"
  end

  create_table "messages", force: :cascade do |t|
    t.bigint "conversation_id", null: false
    t.bigint "sender_id", null: false
    t.text "body", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["conversation_id", "id"], name: "index_messages_on_conversation_id_and_id"
    t.index ["conversation_id"], name: "index_messages_on_conversation_id"
    t.index ["sender_id"], name: "index_messages_on_sender_id"
    t.check_constraint "char_length(btrim(body)) >= 1 AND char_length(btrim(body)) <= 2000", name: "valid_message_length"
  end

  create_table "pets", force: :cascade do |t|
    t.string "name"
    t.string "species"
    t.bigint "owner_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "health", default: 100, null: false
    t.integer "hunger", default: 70, null: false
    t.integer "energy", default: 70, null: false
    t.integer "xp", default: 0, null: false
    t.integer "level", default: 1, null: false
    t.string "state", default: "idle", null: false
    t.datetime "last_updated_at"
    t.datetime "last_fed_at"
    t.datetime "last_played_at"
    t.datetime "last_cleaned_at"
    t.index ["owner_id"], name: "index_pets_on_owner_id"
  end

  create_table "presence_connections", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.uuid "token", null: false
    t.datetime "expires_at", null: false
    t.index ["expires_at"], name: "index_presence_connections_on_expires_at"
    t.index ["token"], name: "index_presence_connections_on_token", unique: true
    t.index ["user_id"], name: "index_presence_connections_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "username", null: false
    t.string "email", null: false
    t.string "password_digest", null: false
    t.string "name"
    t.string "telephone"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "online", default: false, null: false
    t.bigint "presence_version", default: 0, null: false
    t.index ["email"], name: "index_users_on_email", unique: true
    t.index ["username"], name: "index_users_on_username", unique: true
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
  add_foreign_key "conversations", "users", column: "first_user_id"
  add_foreign_key "conversations", "users", column: "second_user_id"
  add_foreign_key "friendships", "users", column: "addressee_id"
  add_foreign_key "friendships", "users", column: "requester_id"
  add_foreign_key "messages", "conversations"
  add_foreign_key "messages", "users", column: "sender_id"
  add_foreign_key "pets", "users", column: "owner_id"
  add_foreign_key "presence_connections", "users"
end
