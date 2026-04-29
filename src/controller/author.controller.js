import {Author, Book} from "../model/index.js";
import {sequelize} from "../config/database.js";

export const findBookAuthors = async (req, res) => {
    const authors = await Book.findByPk(req.params.isbn, {
        attributes: [],
        include: [
            {
                model: Author,
                as: 'authors',
                attributes: {
                    include: ['name', [sequelize.col('birth_date'), 'birthDate']],
                    exclude: ['birth_date']
                },
                through: {
                    attributes: []
                }
            }
        ]
    });
    if (authors) {
        return res.json(authors);
    } else {
        return res.status(404).send({error: `Book with isbn ${req.params.isbn} not found`});
    }
};