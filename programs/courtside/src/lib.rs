use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::{
    anchor::{commit, delegate, ephemeral},
    cpi::DelegateConfig,
    ephem::MagicIntentBundleBuilder,
};
declare_id!("EZZXe5oUJrwBjRUsg3aWUG4ewPehwwfcbj92cafrEEJG");

#[ephemeral]
#[program]
pub mod courtside {
    use super::*;
    pub fn create(ctx: Context<Create>, code: [u8; 8], session: Pubkey) -> Result<()> {
        let m = &mut ctx.accounts.game;
        m.code = code;
        m.players[0] = ctx.accounts.payer.key();
        m.keys[0] = session;
        m.pos = [[-100, 700], [100, 400]];
        Ok(())
    }
    pub fn join(ctx: Context<Play>, session: Pubkey) -> Result<()> {
        let m = &mut ctx.accounts.game;
        require!(
            m.players[1] == Pubkey::default()
                && m.players[0] != ctx.accounts.payer.key()
                && m.keys[0] != session,
            Fault::Invalid
        );
        m.players[1] = ctx.accounts.payer.key();
        m.keys[1] = session;
        Ok(())
    }
    pub fn delegate(ctx: Context<Route>, code: [u8; 8]) -> Result<()> {
        {
            let data = ctx.accounts.pda.try_borrow_data()?;
            let m = Room::try_deserialize(&mut &data[..])?;
            require!(
                m.players[0] == ctx.accounts.payer.key()
                    && m.players[1] != Pubkey::default()
                    && m.winner == 0,
                Fault::Invalid
            );
        }
        ctx.accounts.delegate_pda(
            &ctx.accounts.payer,
            &[b"court", &code],
            DelegateConfig {
                validator: ctx.remaining_accounts.first().map(|a| a.key()),
                ..Default::default()
            },
        )?;
        Ok(())
    }
    pub fn action(ctx: Context<Play>, seq: u32, kind: u8, dx: i16, dz: i16) -> Result<()> {
        let m = &mut ctx.accounts.game;
        let i = m
            .keys
            .iter()
            .position(|k| *k == ctx.accounts.payer.key())
            .ok_or(Fault::Invalid)?;
        let j = 1 - i;
        require!(
            m.winner == 0 && m.players[1] != Pubkey::default() && seq > m.seq[i],
            Fault::Invalid
        );
        let clock = Clock::get()?;
        let slot = clock.slot;
        if m.end == 0 {
            m.end = clock.unix_timestamp + 60;
        }
        m.seq[i] = seq;
        if clock.unix_timestamp >= m.end && m.score[0] != m.score[1] {
            m.winner = if m.score[0] > m.score[1] { 1 } else { 2 };
            return Ok(());
        }
        let near =
            (m.pos[i][0] - m.pos[j][0]).abs() < 130 && (m.pos[i][1] - m.pos[j][1]).abs() < 130;
        match kind {
            0 => {
                let cap = (slot.saturating_sub(m.moved[i]).min(10) * 15) as i32;
                require!(
                    i32::from(dx).abs() + i32::from(dz).abs() <= cap,
                    Fault::Invalid
                );
                m.pos[i][0] = (m.pos[i][0] + dx).clamp(-670, 670);
                m.pos[i][1] = (m.pos[i][1] + dz).clamp(70, 1100);
                m.moved[i] = slot;
            }
            1 => {
                require!(m.owner == i as u8 && m.charge == 0, Fault::Invalid);
                m.charge = slot;
            }
            2 => {
                require!(m.owner == i as u8 && m.charge != 0, Fault::Invalid);
                let held = slot.saturating_sub(m.charge);
                if (10..=17).contains(&held) && !(near && m.guard[j] >= slot) {
                    m.score[i] += 2;
                }
                m.owner = j as u8;
                m.charge = 0;
                if m.score[i] >= 5 || (clock.unix_timestamp >= m.end && m.score[i] != m.score[j]) {
                    m.winner = (i + 1) as u8;
                }
            }
            3 => {
                require!(m.owner != i as u8 && slot > m.guard[i] + 10, Fault::Invalid);
                m.guard[i] = slot + 8;
                if near && m.charge == 0 {
                    m.owner = i as u8;
                }
            }
            _ => return err!(Fault::Invalid),
        }
        Ok(())
    }
    pub fn finish(ctx: Context<Finish>) -> Result<()> {
        require!(ctx.accounts.game.winner != 0, Fault::Invalid);
        MagicIntentBundleBuilder::new(
            ctx.accounts.payer.to_account_info(),
            ctx.accounts.magic_context.to_account_info(),
            ctx.accounts.magic_program.to_account_info(),
        )
        .commit_and_undelegate(&[ctx.accounts.game.to_account_info()])
        .build_and_invoke()?;
        Ok(())
    }
}
#[error_code]
pub enum Fault {
    Invalid,
}
#[account]
pub struct Room {
    pub code: [u8; 8],
    pub players: [Pubkey; 2],
    pub keys: [Pubkey; 2],
    pub pos: [[i16; 2]; 2],
    pub score: [u8; 2],
    pub owner: u8,
    pub winner: u8,
    pub end: i64,
    pub seq: [u32; 2],
    pub moved: [u64; 2],
    pub guard: [u64; 2],
    pub charge: u64,
}
#[derive(Accounts)]
#[instruction(code:[u8;8])]
pub struct Create<'info> {
    #[account(init,payer=payer,space=256,seeds=[b"court",code.as_ref()],bump)]
    pub game: Account<'info, Room>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}
#[derive(Accounts)]
pub struct Play<'info> {
    #[account(mut)]
    pub game: Account<'info, Room>,
    pub payer: Signer<'info>,
}
#[delegate]
#[derive(Accounts)]
pub struct Route<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    /// CHECK: Room data checked in handler and PDA signed by delegation CPI.
    #[account(mut, del)]
    pub pda: UncheckedAccount<'info>,
}
#[commit]
#[derive(Accounts)]
pub struct Finish<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut)]
    pub game: Account<'info, Room>,
}
