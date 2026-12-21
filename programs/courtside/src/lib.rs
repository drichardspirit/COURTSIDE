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
        m.entry = 100;
        m.expires = Clock::get()?.unix_timestamp + 1800;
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
        require!(Clock::get()?.unix_timestamp < m.expires, Fault::Invalid);
        m.keys[1] = session;
        Ok(())
    }
    pub fn delegate(ctx: Context<Route>, code: [u8; 8]) -> Result<()> {
        {
            let mut data = ctx.accounts.pda.try_borrow_mut_data()?;
            let mut m = Room::try_deserialize(&mut &data[..])?;
            require!(
                m.players[0] == ctx.accounts.payer.key()
                    && m.players[1] != Pubkey::default()
                    && m.code == code
                    && !m.routed
                    && m.winner == 0,
                Fault::Invalid
            );
            // This flag and the transfer to the delegation program are atomic.
            m.routed = true;
            m.try_serialize(&mut &mut data[..])?;
        }
        ctx.accounts.delegate_pda(
            &ctx.accounts.payer,
            &[b"court", &code],
            DelegateConfig {
                validator: Some(pubkey!("MEUGGrYPxKk17hCr7wpT6s8dtNokZj5U2L57vjYMS8e")),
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
        let clock = Clock::get()?;
        m.apply(i, seq, kind, dx, dz, clock.slot, clock.unix_timestamp)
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
impl Room {
    fn award(&mut self, i: usize) {
        self.winner = (i + 1) as u8;
        self.points[i] = self.entry * 2;
    }
    fn apply(
        &mut self,
        i: usize,
        seq: u32,
        kind: u8,
        dx: i16,
        dz: i16,
        slot: u64,
        now: i64,
    ) -> Result<()> {
        let m = self;
        let j = 1 - i;
        require!(
            m.routed
                && m.winner == 0
                && m.players[1] != Pubkey::default()
                && seq > m.seq[i]
                && now < m.expires,
            Fault::Invalid
        );
        m.seq[i] = seq;
        m.updated = slot;
        m.now = now;
        if m.end == 0 {
            require!(kind == 4, Fault::Invalid);
            m.ready |= 1 << i;
            if m.ready == 3 {
                m.end = now + 60;
                m.turn = now;
            }
            return Ok(());
        }
        if now >= m.end && m.score[0] != m.score[1] {
            m.award(if m.score[0] > m.score[1] { 0 } else { 1 });
            return Ok(());
        }
        if kind == 4 && now < m.turn + 10 {
            return Ok(());
        }
        if m.charge > 0 && slot > m.charge + 250 {
            m.charge = 0;
        }
        if slot < m.shot + 85 && kind != 0 {
            return err!(Fault::Invalid);
        }
        if now >= m.turn + 10 && m.turn > 0 {
            m.owner = 1 - m.owner;
            m.turn = now;
            m.charge = 0;
            return Ok(());
        }
        let near =
            (m.pos[i][0] - m.pos[j][0]).abs() < 130 && (m.pos[i][1] - m.pos[j][1]).abs() < 130;
        match kind {
            0 => {
                let cap = (slot.saturating_sub(m.moved[i]).min(25) * 5) as i32;
                let norm = (i32::from(dx).abs() + i32::from(dz).abs()).max(cap).max(1);
                m.pos[i][0] = (m.pos[i][0] + (i32::from(dx) * cap / norm) as i16).clamp(-670, 670);
                m.pos[i][1] = (m.pos[i][1] + (i32::from(dz) * cap / norm) as i16).clamp(70, 1100);
                m.moved[i] = slot;
            }
            1 => {
                require!(m.owner == i as u8 && m.charge == 0, Fault::Invalid);
                m.charge = slot;
            }
            2 => {
                require!(m.owner == i as u8 && m.charge != 0, Fault::Invalid);
                let held = slot.saturating_sub(m.charge);
                m.shot = slot;
                m.origin = m.pos[i];
                m.shooter = i as u8;
                m.made = (52..=84).contains(&held) && !(near && m.guard[j] >= slot);
                if m.made {
                    m.score[i] += 2;
                }
                m.owner = j as u8;
                m.turn = now;
                m.charge = 0;
                if m.score[i] >= 5 || (now >= m.end && m.score[i] != m.score[j]) {
                    m.award(i);
                }
            }
            3 => {
                require!(m.owner != i as u8 && slot > m.guard[i] + 60, Fault::Invalid);
                m.guard[i] = slot + 50;
                if near && m.charge == 0 {
                    m.owner = i as u8;
                    m.turn = now;
                }
            }
            _ => return err!(Fault::Invalid),
        }
        Ok(())
    }
}
#[error_code]
pub enum Fault {
    Invalid,
}
#[cfg(test)]
mod tests;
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
    pub routed: bool,
    pub ready: u8,
    pub entry: u16,
    pub points: [u16; 2],
    pub updated: u64,
    pub now: i64,
    pub shot: u64,
    pub origin: [i16; 2],
    pub shooter: u8,
    pub made: bool,
    pub turn: i64,
    pub expires: i64,
}
#[derive(Accounts)]
#[instruction(code:[u8;8])]
pub struct Create<'info> {
    #[account(init,payer=payer,space=320,seeds=[b"court",code.as_ref()],bump)]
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
