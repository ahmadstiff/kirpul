/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/kirpul_escrow.json`.
 */
export type KirpulEscrow = {
  "address": "GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN",
  "metadata": {
    "name": "kirpulEscrow",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Kirpul: escrow USDC/USDT berbasis link klaim"
  },
  "instructions": [
    {
      "name": "claim",
      "docs": [
        "Penerima (pemegang claim keypair) menarik dana ke ATA `recipient`.",
        "`payer` (relayer) membayar fee dan rent ATA penerima bila perlu."
      ],
      "discriminator": [
        62,
        198,
        214,
        193,
        213,
        159,
        108,
        210
      ],
      "accounts": [
        {
          "name": "claim",
          "signer": true
        },
        {
          "name": "payer",
          "docs": [
            "Relayer: fee payer transaksi dan payer rent ATA penerima."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "recipient",
          "docs": [
            "Validasi kepemilikan dilakukan lewat constraint ATA pada `recipient_token`."
          ]
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "claim"
              }
            ]
          }
        },
        {
          "name": "sender",
          "writable": true
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "docs": [
            "ditutup) gagal dengan NotOpen, bukan AccountNotInitialized. Alamat dipaksa lewat",
            "constraint, isi divalidasi oleh SPL Token saat CPI."
          ],
          "writable": true
        },
        {
          "name": "recipientToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "recipient"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "createTransfer",
      "docs": [
        "Pengirim mengunci `amount` USDC atau USDT ke vault milik PDA Transfer."
      ],
      "discriminator": [
        142,
        232,
        86,
        212,
        85,
        158,
        131,
        190
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true
        },
        {
          "name": "claim"
        },
        {
          "name": "mint"
        },
        {
          "name": "senderToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "sender"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "claim"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "transfer"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "expiresAt",
          "type": "i64"
        }
      ]
    },
    {
      "name": "refund",
      "docs": [
        "Pengirim menarik kembali dana setelah expiry bila belum diklaim."
      ],
      "discriminator": [
        2,
        96,
        183,
        251,
        63,
        208,
        46,
        46
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true,
          "relations": [
            "transfer"
          ]
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "transfer.claimPubkey",
                "account": "transfer"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "senderToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "sender"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "transfer",
      "discriminator": [
        175,
        196,
        153,
        160,
        209,
        90,
        145,
        151
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidAmount",
      "msg": "Jumlah harus lebih dari 0"
    },
    {
      "code": 6001,
      "name": "amountTooLarge",
      "msg": "Jumlah melebihi batas 100 USDC/USDT"
    },
    {
      "code": 6002,
      "name": "invalidExpiry",
      "msg": "Masa berlaku harus antara 1 dan 30 hari"
    },
    {
      "code": 6003,
      "name": "invalidMint",
      "msg": "Mint tidak valid (harus 6 desimal dan sesuai transfer)"
    },
    {
      "code": 6004,
      "name": "notOpen",
      "msg": "Transfer sudah tidak berstatus Open"
    },
    {
      "code": 6005,
      "name": "expired",
      "msg": "Transfer sudah kedaluwarsa"
    },
    {
      "code": 6006,
      "name": "notExpired",
      "msg": "Transfer belum kedaluwarsa"
    },
    {
      "code": 6007,
      "name": "unauthorized",
      "msg": "Penandatangan tidak berhak"
    },
    {
      "code": 6008,
      "name": "mintNotAllowed",
      "msg": "Mint tidak diizinkan (hanya USDC atau USDT)"
    }
  ],
  "types": [
    {
      "name": "transfer",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "sender",
            "docs": [
              "Offset 8, tepat setelah discriminator. Dipakai memcmp riwayat pengirim."
            ],
            "type": "pubkey"
          },
          {
            "name": "claimPubkey",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "expiresAt",
            "type": "i64"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "transferStatus"
              }
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "transferStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "open"
          },
          {
            "name": "claimed"
          },
          {
            "name": "refunded"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "maxAmount",
      "docs": [
        "Batas maksimum 100 token (USDC dan USDT sama-sama 6 desimal)."
      ],
      "type": "u64",
      "value": "100000000"
    },
    {
      "name": "transferSeed",
      "type": "bytes",
      "value": "[116, 114, 97, 110, 115, 102, 101, 114]"
    },
    {
      "name": "usdcDecimals",
      "docs": [
        "Desimal mint yang diterima (USDC dan USDT)."
      ],
      "type": "u8",
      "value": "6"
    },
    {
      "name": "usdcMint",
      "docs": [
        "Mint yang boleh dipakai create_transfer. Default devnet; build dengan",
        "`--features mainnet` untuk alamat mainnet."
      ],
      "type": "pubkey",
      "value": "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
    },
    {
      "name": "usdtMint",
      "type": "pubkey",
      "value": "9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L"
    }
  ]
};
